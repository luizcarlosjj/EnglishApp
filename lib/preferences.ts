import type { FeedbackLang, CorrectionLevel } from './types'

const FEEDBACK_LANG_KEY = 'eng_feedback_lang'
const SOUND_KEY = 'eng_sound_enabled'
const CORRECTION_KEY = 'eng_correction_level'

function read(key: string): string | null {
  if (typeof window === 'undefined') return null
  try { return window.localStorage.getItem(key) } catch { return null }
}

function write(key: string, value: string) {
  if (typeof window === 'undefined') return
  try { window.localStorage.setItem(key, value) } catch { /* ignore */ }
}

export function getFeedbackLang(): FeedbackLang {
  return read(FEEDBACK_LANG_KEY) === 'en' ? 'en' : 'pt'
}

export function setFeedbackLang(lang: FeedbackLang) {
  write(FEEDBACK_LANG_KEY, lang)
}

export function getSoundEnabled(): boolean {
  return read(SOUND_KEY) === '1'
}

export function setSoundEnabled(enabled: boolean) {
  write(SOUND_KEY, enabled ? '1' : '0')
}

export const CORRECTION_LEVELS: { value: CorrectionLevel; label: string; desc: string }[] = [
  { value: 'off', label: 'Off', desc: 'Sem correções durante a conversa (só na avaliação)' },
  { value: 'light', label: 'Light', desc: 'Só erros claros, no máximo 1 por mensagem' },
  { value: 'teacher', label: 'Teacher', desc: 'Todos os erros, com a regra explicada' },
]

export function getCorrectionLevel(): CorrectionLevel {
  const v = read(CORRECTION_KEY)
  return v === 'off' || v === 'teacher' ? v : 'light'
}

export function setCorrectionLevel(level: CorrectionLevel) {
  write(CORRECTION_KEY, level)
}

let audioCtx: AudioContext | null = null

// Short, subtle notification blip (~80ms). Fails silently if Web Audio is unavailable.
export function playBlip() {
  if (typeof window === 'undefined') return
  try {
    const Ctor = window.AudioContext
      || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    if (!audioCtx) audioCtx = new Ctor()
    const ctx = audioCtx
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, t)
    osc.frequency.exponentialRampToValueAtTime(1320, t + 0.06)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.08, t + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.09)
  } catch { /* silent */ }
}
