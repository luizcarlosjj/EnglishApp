import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/supabase/server'
import { SCENARIOS } from '@/lib/scenarios'
import { buildVoicePrompt } from '@/lib/prompts'
import { createLiveToken, LIVE_MODEL } from '@/lib/server/voice'
import { startVoiceCall } from '@/lib/server/usage'
import { getStudyContext } from '@/lib/server/study-context'
import { selectContext } from '@/lib/notion/digest'

const HISTORY_WINDOW = 12
const MAX_CONTENT_LENGTH = 2_000

// POST { scenarioCode, messages? } → { token, model, maxSeconds }
// The persona prompt is built here and locked into the ephemeral token.
export async function POST(request: Request) {
  const { user, error: authError } = await requireAuth(request)
  if (!user) return authError!
  if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error: 'Voz não configurada (GEMINI_API_KEY)' }, { status: 503 })

  const body = await request.json().catch(() => null)
  const scenario = SCENARIOS.find(s => s.code === body?.scenarioCode)
  if (!scenario) return NextResponse.json({ error: 'Invalid scenario' }, { status: 400 })

  const history = Array.isArray(body.messages)
    ? body.messages.slice(-HISTORY_WINDOW).flatMap((m: { role?: unknown; content?: unknown }) =>
        m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
          ? [{ role: m.role, content: m.content.slice(0, MAX_CONTENT_LENGTH) }]
          : [])
    : []

  const maxSeconds = await startVoiceCall(user.id)
  if (maxSeconds < 15) {
    return NextResponse.json({ error: 'Limite diário de voz atingido. Volte amanhã!' }, { status: 429 })
  }

  try {
    const ctx = await getStudyContext(user.id)
    const study = ctx ? selectContext(ctx.digest) : undefined
    const token = await createLiveToken(buildVoicePrompt(scenario, history, study), maxSeconds)
    return NextResponse.json({ token, model: LIVE_MODEL, maxSeconds })
  } catch (e: unknown) {
    console.error('Gemini token error:', (e as Error).message)
    return NextResponse.json({ error: 'Voice service unavailable' }, { status: 500 })
  }
}
