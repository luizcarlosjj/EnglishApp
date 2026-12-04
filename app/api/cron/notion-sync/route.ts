import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/supabase/server'
import { notionEnabled } from '@/lib/notion/client'
import { syncStudyContext } from '@/lib/server/study-context'

export const maxDuration = 60

// Daily Vercel Cron: syncs Notion for every admin user. Vercel sends `Authorization: Bearer <CRON_SECRET>`.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!notionEnabled()) return NextResponse.json({ skipped: 'NOTION_TOKEN not set' })

  const { data, error } = await getAdminClient().auth.admin.listUsers({ perPage: 200 })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const admins = data.users.filter(u => u.app_metadata?.is_admin)
  const results = []
  for (const u of admins) {
    try {
      results.push({ user: u.email, ...(await syncStudyContext(u.id)) })
    } catch (e: unknown) {
      results.push({ user: u.email, error: (e as Error).message })
    }
  }
  return NextResponse.json({ synced: results })
}
