// Minimal Notion API client (version 2025-09-03, data sources). Server only.

const NOTION_VERSION = '2025-09-03'
const BASE = 'https://api.notion.com/v1'

export const DATA_SOURCES = {
  vocabulary: process.env.NOTION_VOCABULARY_DS || '42c1a7ba-bfac-81ac-a026-000b8ab01d94',
  mistakes: process.env.NOTION_MISTAKES_DS || '42c1a7ba-bfac-81ec-8268-000b083e17ee',
  lessons: process.env.NOTION_LESSONS_DS || '42c1a7ba-bfac-8188-a509-000bc52e5f7b',
}

export function notionEnabled() {
  return !!process.env.NOTION_TOKEN
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

// Retries on 429/5xx with backoff (Notion averages ~3 req/s)
async function notion<T>(method: string, path: string, body?: unknown): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const resp = await fetch(BASE + path, {
      method,
      headers: {
        Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
        'Notion-Version': NOTION_VERSION,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    })
    if (resp.ok) return resp.json() as Promise<T>
    if ((resp.status === 429 || resp.status >= 500) && attempt < 3) {
      const retryAfter = Number(resp.headers.get('retry-after')) || 2 ** attempt
      await sleep(retryAfter * 1000)
      continue
    }
    throw new Error(`Notion ${resp.status}: ${(await resp.text()).slice(0, 200)}`)
  }
}

export interface NotionPage {
  id: string
  properties: Record<string, NotionProperty>
}

export type NotionProperty =
  | { type: 'title'; title: { plain_text: string }[] }
  | { type: 'rich_text'; rich_text: { plain_text: string }[] }
  | { type: 'select'; select: { name: string } | null }
  | { type: 'number'; number: number | null }
  | { type: 'date'; date: { start: string } | null }
  | { type: string }

// Fetches every row of a data source, paginating sequentially
export async function queryAll(dataSourceId: string): Promise<NotionPage[]> {
  const pages: NotionPage[] = []
  let cursor: string | undefined
  do {
    const res = await notion<{ results: NotionPage[]; has_more: boolean; next_cursor: string | null }>(
      'POST', `/data_sources/${dataSourceId}/query`, { page_size: 100, start_cursor: cursor }
    )
    pages.push(...res.results)
    cursor = res.has_more && res.next_cursor ? res.next_cursor : undefined
  } while (cursor)
  return pages
}

export function createPage(dataSourceId: string, properties: Record<string, unknown>) {
  return notion('POST', '/pages', { parent: { type: 'data_source_id', data_source_id: dataSourceId }, properties })
}

export function updatePage(pageId: string, properties: Record<string, unknown>) {
  return notion('PATCH', `/pages/${pageId}`, { properties })
}

// Reads any simple property as text / number
export function text(p: NotionProperty | undefined): string {
  if (!p) return ''
  if ('title' in p) return p.title.map(t => t.plain_text).join('').trim()
  if ('rich_text' in p) return p.rich_text.map(t => t.plain_text).join('').trim()
  if ('select' in p) return p.select?.name ?? ''
  if ('date' in p) return p.date?.start ?? ''
  if ('number' in p) return p.number == null ? '' : String(p.number)
  return ''
}

export function num(p: NotionProperty | undefined): number | null {
  return p && 'number' in p ? p.number : null
}
