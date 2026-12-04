import { NextResponse, after } from 'next/server'
import { requireAuth } from '@/lib/supabase/server'
import { writebackEnabled, writeMistakesToNotion } from '@/lib/notion/writeback'
import type { Evaluation } from '@/lib/types'

const MAX_TRANSCRIPT_MESSAGES = 80
const MAX_MESSAGE_LENGTH = 2_000
const MAX_EVALUATION_BYTES = 20_000

function asInt(v: unknown, max: number) {
  const n = Math.floor(Number(v))
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0
}

// Whitelists fields and caps sizes so a session row stays small (a few KB)
function buildPayload(body: Record<string, unknown>, userId: string) {
  const code = typeof body.scenario_code === 'string' ? body.scenario_code.slice(0, 40) : ''
  if (!code) return null

  const transcript = Array.isArray(body.transcript)
    ? body.transcript.slice(-MAX_TRANSCRIPT_MESSAGES).flatMap(m =>
        m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
          ? [{ role: m.role, content: m.content.slice(0, MAX_MESSAGE_LENGTH), time: typeof m.time === 'string' ? m.time.slice(0, 8) : '' }]
          : [])
    : []

  const engagementLog = Array.isArray(body.engagement_log)
    ? body.engagement_log.slice(-MAX_TRANSCRIPT_MESSAGES).flatMap(e =>
        e && typeof e.flow === 'string' && typeof e.engagement === 'number'
          ? [{ flow: e.flow.slice(0, 4), engagement: e.engagement }]
          : [])
    : []

  const evaluation = body.evaluation && typeof body.evaluation === 'object'
    && JSON.stringify(body.evaluation).length <= MAX_EVALUATION_BYTES
    ? body.evaluation
    : null

  return {
    user_id: userId,
    scenario_code: code,
    transcript,
    evaluation,
    engagement_log: engagementLog,
    help_count: asInt(body.help_count, 1_000),
    duration_seconds: asInt(body.duration_seconds, 6 * 3600),
  }
}

export async function GET(request: Request) {
  const { user, supabase, error: authError } = await requireAuth(request)
  if (!user) return authError!

  const { data, error } = await supabase!
    .from('sessions')
    .select('id, scenario_code, evaluation, help_count, duration_seconds, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) return NextResponse.json({ error: 'Failed to load sessions' }, { status: 500 })
  return NextResponse.json(data || [])
}

export async function POST(request: Request) {
  const { user, supabase, error: authError } = await requireAuth(request)
  if (!user) return authError!

  const body = await request.json().catch(() => ({}))
  const payload = buildPayload(body, user.id)
  if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 400 })

  const { data, error } = await supabase!
    .from('sessions')
    .insert(payload)
    .select('id')
    .single()

  if (error) return NextResponse.json({ error: 'Failed to save session' }, { status: 500 })

  // Once per saved session, after responding: send mistakes back to the owner's Notion
  const ev = payload.evaluation as Evaluation | null
  if (ev && user.app_metadata?.is_admin && writebackEnabled()) {
    after(() => writeMistakesToNotion(user.id, ev).catch(e => console.error('Notion writeback error:', (e as Error).message)))
  }
  return NextResponse.json(data)
}
