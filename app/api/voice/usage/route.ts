import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/supabase/server'
import { recordVoiceSeconds, MAX_CALL_SECONDS } from '@/lib/server/usage'

// POST { seconds } — duration of a finished voice call, added to today's voice_seconds
export async function POST(request: Request) {
  const { user, error: authError } = await requireAuth(request)
  if (!user) return authError!
  const body = await request.json().catch(() => null)
  const seconds = Math.min(MAX_CALL_SECONDS, Math.max(0, Math.round(Number(body?.seconds) || 0)))
  if (seconds > 0) await recordVoiceSeconds(user.id, seconds)
  return NextResponse.json({ ok: true })
}
