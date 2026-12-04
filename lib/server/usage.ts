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
