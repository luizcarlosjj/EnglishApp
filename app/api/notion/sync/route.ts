import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/supabase/server'
import { notionEnabled } from '@/lib/notion/client'
import { syncStudyContext } from '@/lib/server/study-context'

export const maxDuration = 60

// Manual sync from the profile page (admins only — the Notion workspace is the owner's)
export async function POST(request: Request) {
  const { user, error } = await requireAdmin(request)
  if (!user) return error!
  if (!notionEnabled()) return NextResponse.json({ error: 'NOTION_TOKEN não configurado.' }, { status: 400 })

  try {
    return NextResponse.json(await syncStudyContext(user.id))
  } catch (e: unknown) {
    console.error('Notion sync error:', (e as Error).message)
    return NextResponse.json({ error: 'Falha ao sincronizar com o Notion.' }, { status: 502 })
  }
}
