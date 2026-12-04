import { DATA_SOURCES, createPage, updatePage, notionEnabled } from './client'
import { normalize } from './digest'
import { getStudyContext } from '@/lib/server/study-context'
import type { Evaluation } from '@/lib/types'

export function writebackEnabled() {
  return notionEnabled() && process.env.NOTION_WRITEBACK === '1'
}

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) // YYYY-MM-DD
const rich = (content: string) => ({ rich_text: [{ text: { content: content.slice(0, 500) } }] })

// After a session: bump Count/Last seen of repeated known mistakes and add up to 3 new ones.
// Runs sequentially (Notion has no batch update) and dedupes by normalized text.
export async function writeMistakesToNotion(userId: string, ev: Evaluation) {
  const ctx = await getStudyContext(userId)
  if (!ctx) return // Notion never synced for this user
  const known = new Map(ctx.digest.mistakes.map(m => [normalize(m.wrong), m]))
  const date = { date: { start: today() } }

  const touched = new Set<string>()
  for (const wrong of ev.erros_repetidos ?? []) {
    const m = known.get(normalize(wrong))
    if (!m || touched.has(m.id)) continue
    touched.add(m.id)
    m.count += 1
    await updatePage(m.id, { Count: { number: m.count }, 'Last seen': date })
  }

  for (const n of (ev.erros_novos ?? []).slice(0, 3)) {
    const key = normalize(n.wrong)
    if (!key || known.has(key)) continue
    known.set(key, { id: '', wrong: n.wrong, correct: n.correct, rule: n.rule, count: 1, lastSeen: today() })
    await createPage(DATA_SOURCES.mistakes, {
      Wrong: { title: [{ text: { content: n.wrong.slice(0, 200) } }] },
      Correct: rich(n.correct),
      Rule: rich(n.rule),
      Count: { number: 1 },
      'Last seen': date,
    })
  }
}
