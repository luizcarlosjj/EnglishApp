'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { LiveServerMessage, Session } from '@google/genai'
import type { Message } from '@/lib/types'
import { requestVoiceToken, reportVoiceSeconds } from '@/lib/api'

export type CallStatus = 'idle' | 'connecting' | 'live' | 'error'

const IN_RATE = 16_000   // Gemini Live expects 16 kHz 16-bit mono PCM
const OUT_RATE = 24_000  // and replies with 24 kHz 16-bit mono PCM

// AudioWorklet that forwards ~100 ms Float32 chunks of mic audio to the main thread
const WORKLET = `class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(1600); this.n = 0 }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (ch) for (let i = 0; i < ch.length; i++) {
      this.buf[this.n++] = ch[i]
      if (this.n === this.buf.length) { this.port.postMessage(this.buf.slice()); this.n = 0 }
    }
    return true
  }
}
registerProcessor('mic', Mic)`

function floatToPcm64(f32: Float32Array): string {
  const bytes = new Uint8Array(f32.length * 2)
  const view = new DataView(bytes.buffer)
  for (let i = 0; i < f32.length; i++) {
    const s = Math.max(-1, Math.min(1, f32[i]))
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

function pcm64ToFloat(b64: string): Float32Array<ArrayBuffer> {
  const bin = atob(b64)
  const view = new DataView(new ArrayBuffer(bin.length))
  for (let i = 0; i < bin.length; i++) view.setUint8(i, bin.charCodeAt(i))
  const out = new Float32Array(bin.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 0x8000
  return out
}

interface Callbacks {
  onUserText: (text: string) => void
  onPersonaText: (text: string) => void
}

// Voice call with the persona via Gemini Live. The browser talks to Google directly using a
// single-use ephemeral token from /api/voice/token; transcripts are handed back as chat messages.
export function useLiveCall({ onUserText, onPersonaText }: Callbacks) {
  const [status, setStatus] = useState<CallStatus>('idle')
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [muted, setMuted] = useState(false)
  const [caption, setCaption] = useState<{ role: 'user' | 'assistant'; text: string } | null>(null)

  const session = useRef<Session | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const inCtx = useRef<AudioContext | null>(null)
  const outCtx = useRef<AudioContext | null>(null)
  const playing = useRef<Set<AudioBufferSourceNode>>(new Set())
  const nextPlay = useRef(0)
  const userBuf = useRef('')
  const aiBuf = useRef('')
  const mutedRef = useRef(false)
  const startedAt = useRef(0)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const authToken = useRef('')
  const cbs = useRef({ onUserText, onPersonaText })
  cbs.current = { onUserText, onPersonaText }

  const flushUser = useCallback(() => {
    const t = userBuf.current.trim()
    userBuf.current = ''
    if (t) cbs.current.onUserText(t)
  }, [])

  const flushPersona = useCallback(() => {
    const t = aiBuf.current.trim()
    aiBuf.current = ''
    if (t) cbs.current.onPersonaText(t)
  }, [])

  const stopPlayback = useCallback(() => {
    playing.current.forEach(src => { try { src.stop() } catch { /* already stopped */ } })
    playing.current.clear()
    nextPlay.current = 0
  }, [])

  const cleanup = useCallback(() => {
    if (timer.current) clearInterval(timer.current)
    timer.current = null
    try { session.current?.close() } catch { /* ignore */ }
    session.current = null
    stream.current?.getTracks().forEach(t => t.stop())
    stream.current = null
    stopPlayback()
    inCtx.current?.close().catch(() => {})
    outCtx.current?.close().catch(() => {})
    inCtx.current = outCtx.current = null
    if (startedAt.current && authToken.current) {
      reportVoiceSeconds((Date.now() - startedAt.current) / 1000, authToken.current)
    }
    startedAt.current = 0
  }, [stopPlayback])

  const hangUp = useCallback(() => {
    flushUser()
    flushPersona()
    cleanup()
    setCaption(null)
    setStatus('idle')
  }, [cleanup, flushUser, flushPersona])

  const handleMessage = useCallback((msg: LiveServerMessage) => {
    const sc = msg.serverContent
    if (!sc) return
    if (sc.inputTranscription?.text) {
      userBuf.current += sc.inputTranscription.text
      setCaption({ role: 'user', text: userBuf.current })
    }
    if (sc.outputTranscription?.text) {
      flushUser()  // the persona started answering → the user's turn is over
      aiBuf.current += sc.outputTranscription.text
      setCaption({ role: 'assistant', text: aiBuf.current })
    }
    for (const part of sc.modelTurn?.parts ?? []) {
      const data = part.inlineData?.data
      const ctx = outCtx.current
      if (!data || !ctx) continue
      const pcm = pcm64ToFloat(data)
      const buf = ctx.createBuffer(1, pcm.length, OUT_RATE)
      buf.copyToChannel(pcm, 0)
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.connect(ctx.destination)
      nextPlay.current = Math.max(nextPlay.current, ctx.currentTime)
      src.start(nextPlay.current)
      nextPlay.current += buf.duration
      playing.current.add(src)
      src.onended = () => playing.current.delete(src)
    }
    if (sc.interrupted) { stopPlayback(); flushPersona() }
    if (sc.turnComplete) { flushUser(); flushPersona() }
  }, [flushUser, flushPersona, stopPlayback])

  const start = useCallback(async (scenarioCode: string, history: Message[], token: string) => {
    if (session.current) return
    authToken.current = token
    setError('')
    setCaption(null)
    setElapsed(0)
    setMuted(false)
    mutedRef.current = false
    setStatus('connecting')
    try {
      // Mic + audio contexts first: must run inside the user's click gesture (iOS/Safari)
      stream.current = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      inCtx.current = new AudioContext({ sampleRate: IN_RATE })
      outCtx.current = new AudioContext({ sampleRate: OUT_RATE })

      const { token: liveToken, model, maxSeconds } = await requestVoiceToken(scenarioCode, history, token)
      const { GoogleGenAI, Modality } = await import('@google/genai')  // only loaded when calling
      const ai = new GoogleGenAI({ apiKey: liveToken, httpOptions: { apiVersion: 'v1alpha' } })
      session.current = await ai.live.connect({
        model,
        config: { responseModalities: [Modality.AUDIO], inputAudioTranscription: {}, outputAudioTranscription: {} },
        callbacks: {
          onmessage: handleMessage,
          onerror: (e) => { console.error('Live error', e); setError('A ligação caiu.'); cleanup(); setStatus('error') },
          onclose: () => { if (session.current) hangUp() },
        },
      })

      const ctx = inCtx.current!
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }))
      await ctx.audioWorklet.addModule(url)
      URL.revokeObjectURL(url)
      const node = new AudioWorkletNode(ctx, 'mic')
      node.port.onmessage = (e: MessageEvent<Float32Array>) => {
        if (mutedRef.current || !session.current) return
        session.current.sendRealtimeInput({ audio: { data: floatToPcm64(e.data), mimeType: `audio/pcm;rate=${IN_RATE}` } })
      }
      ctx.createMediaStreamSource(stream.current).connect(node)

      // Persona speaks first, like answering the phone
      session.current.sendRealtimeInput({ text: '(The user is calling you. Answer the call.)' })

      startedAt.current = Date.now()
      timer.current = setInterval(() => {
        const s = Math.floor((Date.now() - startedAt.current) / 1000)
        setElapsed(s)
        if (s >= maxSeconds) hangUp()
      }, 500)
      setStatus('live')
    } catch (e: unknown) {
      const msg = (e as Error).message || ''
      setError(
        msg.startsWith('Limite') || msg.startsWith('Voz') ? msg
          : (e as Error).name === 'NotAllowedError' ? 'Permita o acesso ao microfone para ligar.'
          : 'Não foi possível conectar a ligação.'
      )
      cleanup()
      setStatus('error')
    }
  }, [handleMessage, cleanup, hangUp])

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current
    setMuted(mutedRef.current)
    if (mutedRef.current) session.current?.sendRealtimeInput({ audioStreamEnd: true })
  }, [])

  useEffect(() => cleanup, [cleanup])

  return { status, error, elapsed, muted, caption, start, hangUp, toggleMute }
}
