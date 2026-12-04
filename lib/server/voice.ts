import { GoogleGenAI, Modality, type LiveConnectConfig } from '@google/genai'

// Server-only: issues single-use ephemeral tokens for Gemini Live (the API key never reaches the browser).
export const LIVE_MODEL = process.env.GEMINI_LIVE_MODEL || 'gemini-3.8-live'

const genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { apiVersion: 'v1alpha' } })

// Client must connect with exactly this config — the token locks it (systemInstruction stays server-built).
export function liveConfig(systemInstruction?: string): LiveConnectConfig {
  const voiceName = process.env.GEMINI_LIVE_VOICE
  return {
    responseModalities: [Modality.AUDIO],
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    ...(voiceName ? { speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } } : {}),
    ...(systemInstruction ? { systemInstruction } : {}),
  }
}

export async function createLiveToken(systemInstruction: string, maxSeconds: number): Promise<string> {
  const nowMs = Date.now()
  const token = await genai.authTokens.create({
    config: {
      uses: 1,
      newSessionExpireTime: new Date(nowMs + 60_000).toISOString(),            // must connect within 1 min
      expireTime: new Date(nowMs + (maxSeconds + 120) * 1_000).toISOString(),   // call can't outlive the allowance
      liveConnectConstraints: { model: LIVE_MODEL, config: liveConfig(systemInstruction) },
      lockAdditionalFields: [],
    },
  })
  if (!token.name) throw new Error('Empty Gemini token')
  return token.name
}
