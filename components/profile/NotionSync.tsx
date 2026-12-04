'use client'
import { useState, useEffect, useCallback } from 'react'

interface Status {
  synced: boolean
  synced_at?: string
  counts?: { vocab: number; mistakes: number; lessons: number }
}

function timeAgo(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `há ${h}h`
  return `há ${Math.round(h / 24)} dia(s)`
}

export function NotionSync({ token }: { token: string }) {
  const [status, setStatus] = useState<Status | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const load = useCallback(() => {
    fetch('/api/study-context', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(setStatus)
      .catch(() => setStatus({ synced: false }))
  }, [token])

  useEffect(() => { load() }, [load])

  async function handleSync() {
    setSyncing(true)
    setMsg(null)
    try {
      const res = await fetch('/api/notion/sync', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (!res.ok) setMsg({ ok: false, text: data.error || 'Erro ao sincronizar.' })
      else {
        setMsg({ ok: true, text: data.changed ? 'Sincronizado — conteúdo atualizado.' : 'Sincronizado — nada mudou.' })
        load()
      }
    } catch {
      setMsg({ ok: false, text: 'Erro de rede.' })
    }
    setSyncing(false)
  }

  return (
    <section className="bg-wa-dark2 border border-wa-border rounded-xl p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-footnote font-semibold text-white">Notion</h2>
          <p className="text-caption text-wa-sub mt-0.5">
            {!status ? 'Carregando…'
              : status.synced && status.synced_at ? `Sincronizado ${timeAgo(status.synced_at)}`
              : 'Ainda não sincronizado'}
          </p>
        </div>
        <button
          onClick={handleSync} disabled={syncing}
          className="bg-wa-green text-wa-dark font-semibold text-footnote px-4 py-2 rounded-lg hover:bg-wa-teal transition-colors disabled:opacity-50 flex-shrink-0"
        >
          {syncing ? 'Sincronizando…' : 'Sincronizar'}
        </button>
      </div>
      {status?.counts && (
        <div className="flex gap-4 mt-3 text-caption text-wa-sub">
          <span><strong className="text-white">{status.counts.vocab}</strong> palavras</span>
          <span><strong className="text-white">{status.counts.mistakes}</strong> erros</span>
          <span><strong className="text-white">{status.counts.lessons}</strong> aulas</span>
        </div>
      )}
      {msg && <p className={`text-caption mt-2 ${msg.ok ? 'text-wa-green' : 'text-danger'}`}>{msg.text}</p>}
    </section>
  )
}
