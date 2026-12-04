import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/supabase/server'
import { getStudyContext, countsOf } from '@/lib/server/study-context'

// Summary of the user's Notion digest (status + themes). ETag lets the browser revalidate cheaply.
export async function GET(request: Request) {
  const { user, error } = await requireAuth(request)
  if (!user) return error!

  const ctx = await getStudyContext(user.id)
  if (!ctx) return NextResponse.json({ synced: false })

  const etag = `"${ctx.hash}-${ctx.synced_at}"`
  const headers = { ETag: etag, 'Cache-Control': 'private, no-cache' }
  if (request.headers.get('if-none-match') === etag) return new NextResponse(null, { status: 304, headers })

  return NextResponse.json({
    synced: true,
    synced_at: ctx.synced_at,
    counts: countsOf(ctx.digest),
    themes: ctx.digest.themes,
  }, { headers })
}
