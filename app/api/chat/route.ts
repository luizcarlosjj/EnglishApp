import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/supabase/server'
import { SCENARIOS } from '@/lib/scenarios'
import { personaReply, helperSuggestions, evaluate, type ChatMessage } from '@/lib/server/ai'
import type { EngagementEntry } from '@/lib/types'

const PERSONA_WINDOW = 12          // persona only sees the last N messages
const MAX_EVAL_MESSAGES = 80
const MAX_CONTENT_LENGTH = 2_000
const MAX_HELP_TEXT = 500

// Per-user rate limiting: 30 requests/minute (in-memory, per-instance)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT = 30
const RATE_WINDOW_MS = 60_000

function checkRateLimit(userId: string): boolean {
  const now = Date.now()
  // Prune expired entries to avoid memory leaks
  if (rateLimitMap.size > 500) {
    for (const [key, val] of rateLimitMap) {
      if (now > val.resetAt) rateLimitMap.delete(key)
    }
  }
  const entry = rateLimitMap.get(userId)
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS })
    return true
  }
  if (entry.count >= RATE_LIMIT) return false
  entry.count++
  return true
}

function bad(error: string) {
  return NextResponse.json({ error }, { status: 400 })
}

// Only user/assistant roles with bounded content — never system prompts from the client
function parseMessages(raw: unknown, max: number): ChatMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null
  const out: ChatMessage[] = []
  for (const m of raw.slice(-max)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return null
    out.push({ role: m.role, content: m.content.slice(0, MAX_CONTENT_LENGTH) })
  }
  return out
}

function parseEngagementLog(raw: unknown): EngagementEntry[] {
  if (!Array.isArray(raw)) return []
  return raw.slice(-40).flatMap(e =>
    e && ['good', 'ok', 'bad'].includes(e.flow) && typeof e.engagement === 'number'
      ? [{ flow: e.flow, engagement: e.engagement }]
      : []
  )
}

export async function POST(request: Request) {
  const { user, error: authError } = await requireAuth(request)
  if (!user) return authError!

  if (!checkRateLimit(user.id)) {
    return NextResponse.json({ error: 'Rate limit exceeded. Wait a moment.' }, { status: 429 })
  }

  const body = await request.json().catch(() => null)
  if (!body) return bad('Invalid body')

  const scenario = SCENARIOS.find(s => s.code === body.scenarioCode)
  if (!scenario) return bad('Invalid scenario')

  try {
    switch (body.tier) {
      case 'persona': {
        const messages = parseMessages(body.messages, PERSONA_WINDOW)
        if (!messages) return bad('Invalid messages')
        const engagement = Math.min(100, Math.max(0, Number(body.engagement) || 0))
        return NextResponse.json(await personaReply(scenario, engagement, messages))
      }
      case 'helper': {
        const text = typeof body.text === 'string' ? body.text.trim() : ''
        if (!text || text.length > MAX_HELP_TEXT) return bad('Invalid text')
        return NextResponse.json({ suggestions: await helperSuggestions(scenario, text) })
      }
      case 'evaluator': {
        const messages = parseMessages(body.messages, MAX_EVAL_MESSAGES)
        if (!messages) return bad('Invalid messages')
        const helpCount = Math.max(0, Math.floor(Number(body.helpCount) || 0))
        const lang = body.feedbackLang === 'en' ? 'en' : 'pt'
        const evaluation = await evaluate(scenario, messages, helpCount, parseEngagementLog(body.engagementLog), lang)
        return NextResponse.json({ evaluation })
      }
      default:
        return bad('Invalid tier')
    }
  } catch (e: unknown) {
    console.error('OpenAI error:', (e as Error).message)
    return NextResponse.json({ error: 'AI service unavailable' }, { status: 500 })
  }
}
