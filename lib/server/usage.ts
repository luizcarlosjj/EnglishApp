import { getAdminClient } from '@/lib/supabase/server'

const DAILY_REQUEST_LIMIT = Number(process.env.DAILY_REQUEST_LIMIT) || 300

// Counts one AI request for today and returns whether the user is still within the daily limit.
// Fails open (allows the request) if the usage table/function isn't set up yet.
export async function consumeDailyRequest(userId: string): Promise<boolean> {
  const { data, error } = await getAdminClient().rpc('increment_usage', { p_user: userId, p_requests: 1, p_voice_seconds: 0 })
  if (error) {
    console.error('usage_daily error:', error.message)
    return true
  }
  const row = Array.isArray(data) ? data[0] : data
  return !row || row.out_requests <= DAILY_REQUEST_LIMIT
}

const DAILY_VOICE_SECONDS = Number(process.env.DAILY_VOICE_SECONDS) || 1_800
export const MAX_CALL_SECONDS = 600

// Counts one request for a new voice call and returns how many voice seconds are left today (0 = blocked).
// Fails open (one full call) if the usage table/function isn't set up yet.
export async function startVoiceCall(userId: string): Promise<number> {
  const { data, error } = await getAdminClient().rpc('increment_usage', { p_user: userId, p_requests: 1, p_voice_seconds: 0 })
  if (error) {
    console.error('usage_daily error:', error.message)
    return MAX_CALL_SECONDS
  }
  const row = Array.isArray(data) ? data[0] : data
  if (!row) return MAX_CALL_SECONDS
  if (row.out_requests > DAILY_REQUEST_LIMIT) return 0
  return Math.max(0, Math.min(MAX_CALL_SECONDS, DAILY_VOICE_SECONDS - row.out_voice_seconds))
}

// Adds the duration of a finished call (reported by the client) to today's voice_seconds.
export async function recordVoiceSeconds(userId: string, seconds: number): Promise<void> {
  const { error } = await getAdminClient().rpc('increment_usage', { p_user: userId, p_requests: 0, p_voice_seconds: seconds })
  if (error) console.error('usage_daily error:', error.message)
}
