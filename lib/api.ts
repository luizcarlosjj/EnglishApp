import type { Message, EngagementEntry, Evaluation, FeedbackLang, PersonaReply, HelpSuggestion, CorrectionLevel } from './types'

async function postChat<T>(body: Record<string, unknown>, token: string): Promise<T> {
  const resp = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(body),
  })
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}))
    throw new Error((err as Record<string, string>).error || String(resp.status))
  }
  return resp.json()
}

const toHistory = (messages: Message[]) => messages.map(m => ({ role: m.role, content: m.content }))

export function requestPersonaReply(scenarioCode: string, engagement: number, messages: Message[], correction: CorrectionLevel, token: string) {
  return postChat<PersonaReply>({ tier: 'persona', scenarioCode, engagement, correction, messages: toHistory(messages) }, token)
}

export async function requestHelp(scenarioCode: string, text: string, token: string) {
  const data = await postChat<{ suggestions: HelpSuggestion[] }>({ tier: 'helper', scenarioCode, text }, token)
  return data.suggestions
}

export async function requestEvaluation(
  scenarioCode: string,
  messages: Message[],
  helpCount: number,
  engagementLog: EngagementEntry[],
  feedbackLang: FeedbackLang,
  token: string
) {
  const data = await postChat<{ evaluation: Evaluation }>({
    tier: 'evaluator', scenarioCode, messages: toHistory(messages), helpCount, engagementLog, feedbackLang,
  }, token)
  return data.evaluation
}

// Never throws — returns true if the session was saved, false otherwise.
export async function saveSession(payload: Record<string, unknown>, token: string): Promise<boolean> {
  try {
    const resp = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(payload),
    })
    return resp.ok
  } catch {
    return false
  }
}

export async function fetchSessions(token: string) {
  const resp = await fetch('/api/sessions', {
    headers: { Authorization: 'Bearer ' + token },
  })
  if (!resp.ok) throw new Error('Failed to load sessions')
  return resp.json()
}

export async function requestVoiceToken(scenarioCode: string, messages: Message[], token: string) {
  const resp = await fetch('/api/voice/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ scenarioCode, messages: toHistory(messages) }),
  })
  const data = await resp.json().catch(() => ({}))
  if (!resp.ok) throw new Error((data as Record<string, string>).error || String(resp.status))
  return data as { token: string; model: string; maxSeconds: number }
}

// Fire-and-forget: duration of a finished voice call for the daily voice limit
export function reportVoiceSeconds(seconds: number, token: string) {
  fetch('/api/voice/usage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ seconds }),
    keepalive: true,
  }).catch(() => {})
}
