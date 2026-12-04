'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { fetchSessions } from '@/lib/api'
import { findScenario } from '@/lib/personas'
import { formatDate } from '@/lib/utils'
import type { Session } from '@/lib/types'
import { BottomNav } from '@/components/layout/BottomNav'
import dynamic from 'next/dynamic'

// Loaded on demand (only when a session is opened)
const SessionDetailModal = dynamic(() => import('@/components/progress/SessionDetailModal').then(m => m.SessionDetailModal))
const PAGE_SIZE = 30

function scoreColor(score: number) {
  if (score >= 75) return 'text-success'
  if (score >= 50) return 'text-warning'
  return 'text-danger'
}

function scoreBg(score: number) {
  if (score >= 75) return 'bg-success/15 border-success/40'
  if (score >= 50) return 'bg-warning/15 border-warning/40'
  return 'bg-danger/15 border-danger/40'
}

function fmtDuration(secs: number) {
  if (!secs) return null
  const m = Math.floor(secs / 60)
  return m > 0 ? `${m} min` : `${secs}s`
}

function fmtTotalTime(secs: number) {
  if (!secs) return '–'
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  if (h > 0) return `${h}h ${m}min`
  return `${m} min`
}

export default function ProgressPage() {
  const { user, loading, token } = useAuth()
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [fetching, setFetching] = useState(true)
  const [shown, setShown] = useState(PAGE_SIZE)
  const [fetchError, setFetchError] = useState('')
  const [selected, setSelected] = useState<Session | null>(null)

  useEffect(() => {
    if (!loading && !user) { router.replace('/login'); return }
    if (!loading && user && token) {
      fetchSessions(token)
        .then(data => { setSessions(data); setFetching(false) })
        .catch(() => { setFetchError('Erro ao carregar histórico.'); setFetching(false) })
    }
  }, [user, loading, token, router])

  const scores = sessions
    .map(s => s.evaluation?.nota_geral)
    .filter((n): n is number => typeof n === 'number')
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0
  const best = scores.length ? Math.max(...scores) : 0
  const totalSecs = sessions.reduce((a, s) => a + (s.duration_seconds || 0), 0)

  // Chart — last 15 sessions, oldest → newest
  const chartPts = scores.slice(0, 15).reverse()

  function buildChart() {
    const W = 400, H = 90, PAD = 4
    const step = chartPts.length > 1 ? (W - PAD * 2) / (chartPts.length - 1) : 0
    const y = (v: number) => PAD + (H - PAD * 2) * (1 - v / 100)
    const pts = chartPts.map((v, i) => `${PAD + i * step},${y(v)}`).join(' ')

    // area fill points
    const areaFirst = `${PAD},${H}`
    const areaLast = `${PAD + (chartPts.length - 1) * step},${H}`
    const areaPath = `${areaFirst} ${pts} ${areaLast}`

    // grid lines at 25, 50, 75
    const gridLines = [25, 50, 75].map(val => ({
      y: y(val),
      label: String(val),
    }))

    return (
      <>
        {/* grid */}
        {gridLines.map(g => (
          <g key={g.label}>
            <line x1={PAD} y1={g.y} x2={W - PAD} y2={g.y} className="stroke-surface-elevated" strokeWidth="1"/>
            <text x={W - 2} y={g.y + 4} textAnchor="end" className="fill-muted" fontSize="9">{g.label}</text>
          </g>
        ))}
        {/* area */}
        <polygon points={areaPath} className="fill-primary" fillOpacity="0.07"/>
        {/* line */}
        <polyline points={pts} fill="none" className="stroke-primary" strokeWidth="2" strokeLinejoin="round"/>
        {/* dots */}
        {chartPts.map((v, i) => (
          <circle key={i} cx={PAD + i * step} cy={y(v)} r="3.5" className="fill-primary stroke-surface" strokeWidth="1.5"/>
        ))}
      </>
    )
  }

  return (
    <div className="flex flex-col h-full bg-wa-dark">
      {/* Header */}
      <div className="bg-wa-dark2 border-b border-wa-border content-gutter py-4 flex-shrink-0">
        <h1 className="text-title font-bold">Meu Progresso</h1>
      </div>

      <div className="flex-1 scroll-area content-gutter-0">
        {fetching && (
          <div className="flex items-center justify-center py-20 text-wa-sub text-footnote">Carregando…</div>
        )}
        {fetchError && !fetching && (
          <div className="text-center text-danger py-20 text-footnote">{fetchError}</div>
        )}
        {!fetching && !fetchError && sessions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-wa-sub text-center px-8">
            <div className="text-5xl mb-4">📭</div>
            <p className="text-footnote leading-relaxed">Nenhuma conversa concluída ainda.<br/>Complete um cenário para ver seu progresso aqui.</p>
          </div>
        )}

        {!fetching && !fetchError && sessions.length > 0 && (
          <div className="p-4 flex flex-col gap-4">

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="Conversas" value={sessions.length} sub="concluídas" />
              <StatCard label="Tempo total" value={fmtTotalTime(totalSecs)} />
              <StatCard label="Nota média" value={avg || '–'} sub={avg ? '/100' : undefined}
                valueClass={avg ? scoreColor(avg) : 'text-wa-sub'} />
              <StatCard label="Melhor nota" value={best || '–'} sub={best ? '/100' : undefined}
                valueClass={best ? scoreColor(best) : 'text-wa-sub'} />
            </div>

            {/* Chart */}
            {chartPts.length >= 2 && (
              <div className="bg-wa-dark2 border border-wa-border rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-footnote font-semibold text-white">Evolução das notas</h3>
                  <span className="text-caption text-wa-sub">{chartPts.length} sessões</span>
                </div>
                <svg width="100%" height="90" viewBox="0 0 400 90" preserveAspectRatio="none">
                  {buildChart()}
                </svg>
                <div className="flex justify-between mt-2 text-caption text-wa-sub">
                  <span>mais antigo</span>
                  <span>mais recente</span>
                </div>
              </div>
            )}

            {/* History */}
            <div>
              <h3 className="text-footnote font-semibold text-white mb-2.5">Histórico</h3>
              <div className="flex flex-col gap-2">
                {sessions.slice(0, shown).map(s => {
                  const sc = findScenario(s.scenario_code)
                  const score = s.evaluation?.nota_geral
                  const dur = fmtDuration(s.duration_seconds)
                  const date = formatDate(s.created_at)
                  const objective = s.evaluation?.objetivo_alcancado

                  return (
                    <div key={s.id} onClick={() => setSelected(s)} className="bg-wa-dark2 border border-wa-border hover:border-wa-green/40 rounded-xl p-3.5 flex gap-3 items-start cursor-pointer transition-colors">
                      {/* Emoji */}
                      <div className="text-headline leading-none flex-shrink-0 mt-0.5">
                        {sc?.emoji || '💬'}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-footnote text-white leading-snug">
                          {sc?.title_pt || s.scenario_code}
                        </div>
                        <div className="text-wa-sub text-caption italic mb-1.5">{sc?.title}</div>
                        <div className="flex items-center gap-2 flex-wrap text-caption text-wa-sub">
                          <span>{date}</span>
                          {dur && <><span>·</span><span>{dur}</span></>}
                          {objective !== undefined && (
                            <><span>·</span>
                            <span className={objective ? 'text-success' : 'text-warning'}>
                              {objective ? '🎯 objetivo' : '😅 incompleto'}
                            </span></>
                          )}
                        </div>
                      </div>

                      {/* Score + chevron */}
                      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                        {score != null && (
                          <div className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center ${scoreBg(score)}`}>
                            <span className={`text-body font-bold leading-none ${scoreColor(score)}`}>{score}</span>
                            <span className={`text-caption leading-none mt-0.5 ${scoreColor(score)} opacity-70`}>/100</span>
                          </div>
                        )}
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 text-wa-sub">
                          <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    </div>
                  )
                })}
              </div>
              {sessions.length > shown && (
                <button
                  onClick={() => setShown(n => n + PAGE_SIZE)}
                  className="mt-3 w-full min-h-touch rounded-control border border-line text-footnote text-fg-secondary hover:text-fg active:bg-white/5 transition-colors duration-fast"
                >
                  Mostrar mais ({sessions.length - shown})
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {selected && <SessionDetailModal session={selected} onClose={() => setSelected(null)} />}
      <BottomNav active="progress" />
    </div>
  )
}

function StatCard({
  label, value, sub, valueClass = 'text-wa-green',
}: {
  label: string
  value: string | number
  sub?: string
  valueClass?: string
}) {
  return (
    <div className="bg-wa-dark2 border border-wa-border rounded-xl p-3.5">
      <div className="text-caption text-wa-sub mb-1">{label}</div>
      <div className="flex items-baseline gap-1">
        <span className={`text-headline font-bold ${valueClass}`}>{value}</span>
        {sub && <span className="text-caption text-wa-sub">{sub}</span>}
      </div>
    </div>
  )
}
