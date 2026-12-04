import { getAdminClient } from '@/lib/supabase/server'
import { buildDigest } from '@/lib/notion/digest'
import type { StudyDigest } from '@/lib/types'

export interface StudyContextRow {
  digest: StudyDigest
  hash: string
  synced_at: string
}

// Short in-memory cache so each chat message doesn't hit the DB
const cache = new Map<string, { row: StudyContextRow | null; at: number }>()
const TTL_MS = 5 * 60_000

export async function getStudyContext(userId: string): Promise<StudyContextRow | null> {
  const hit = cache.get(userId)
  if (hit && Date.now() - hit.at < TTL_MS) return hit.row
  const { data, error } = await getAdminClient()
    .from('study_context')
    .select('digest, hash, synced_at')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) console.error('study_context error:', error.message)
  const row = (data as StudyContextRow | null) ?? null
  cache.set(userId, { row, at: Date.now() })
  return row
}

// Reads Notion and stores the digest for the user. Skips the write if nothing changed.
export async function syncStudyContext(userId: string) {
  const { digest, hash } = await buildDigest()
  const current = await getStudyContext(userId)
  const synced_at = new Date().toISOString()
  const { error } = await getAdminClient()
    .from('study_context')
    .upsert({ user_id: userId, digest: current?.hash === hash ? current.digest : digest, hash, synced_at })
  if (error) throw new Error(error.message)
  cache.set(userId, { row: { digest, hash, synced_at }, at: Date.now() })
  return { hash, synced_at, changed: current?.hash !== hash, counts: countsOf(digest) }
}

export function countsOf(d: StudyDigest) {
  return { vocab: d.vocab.length, mistakes: d.mistakes.length, lessons: d.lessons.length }
}
