import { createHash } from 'crypto'
import { DATA_SOURCES, queryAll, text, num } from './client'
import type { StudyDigest } from '@/lib/types'

export function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()
}

// Reads the three Notion data sources and builds a compact digest (only useful fields)
export async function buildDigest(): Promise<{ digest: StudyDigest; hash: string }> {
  // Sequential on purpose — respects Notion's rate limit
  const vocabPages = await queryAll(DATA_SOURCES.vocabulary)
  const mistakePages = await queryAll(DATA_SOURCES.mistakes)
  const lessonPages = await queryAll(DATA_SOURCES.lessons)

  const vocab = vocabPages
    .map(p => ({
      word: text(p.properties['Word']),
      translation: text(p.properties['Translation']),
      theme: text(p.properties['Theme']),
      lesson: num(p.properties['Lesson']),
      status: text(p.properties['Status']) || 'new',
    }))
    .filter(v => v.word)

  const mistakes = mistakePages
    .map(p => ({
      id: p.id,
      wrong: text(p.properties['Wrong']),
      correct: text(p.properties['Correct']),
      rule: text(p.properties['Rule']),
      count: num(p.properties['Count']) ?? 1,
      lastSeen: text(p.properties['Last seen']),
    }))
    .filter(m => m.wrong)
    .sort((a, b) => b.count - a.count || b.lastSeen.localeCompare(a.lastSeen))

  const lessons = lessonPages
    .map(p => ({
      number: num(p.properties['Number']),
      title: text(p.properties['Title']),
      theme: text(p.properties['Theme']),
      date: text(p.properties['Date']),
      keyPhrases: text(p.properties['Key phrases']),
    }))
    .filter(l => l.title)
    .sort((a, b) => (b.number ?? 0) - (a.number ?? 0))

  const themes = [...new Set([...lessons.map(l => l.theme), ...vocab.map(v => v.theme)].filter(Boolean))]

  const digest: StudyDigest = { vocab, mistakes, lessons, themes }
  const hash = createHash('sha1').update(JSON.stringify(digest)).digest('hex').slice(0, 16)
  return { digest, hash }
}

// Picks what goes into a prompt: ~15 words (theme first, then "learning" from recent lessons) + top mistakes
export function selectContext(d: StudyDigest, theme?: string, maxWords = 15, maxMistakes = 5) {
  const score = (v: StudyDigest['vocab'][number]) =>
    (theme && v.theme.toLowerCase() === theme.toLowerCase() ? 1000 : 0) +
    (v.status === 'learning' ? 100 : v.status === 'new' ? 50 : 0) +
    (v.lesson ?? 0)
  const words = d.vocab
    .filter(v => v.status !== 'known')
    .sort((a, b) => score(b) - score(a))
    .slice(0, maxWords)
  return { words, mistakes: d.mistakes.slice(0, maxMistakes) }
}
