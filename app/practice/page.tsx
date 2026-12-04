'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { useChatStore } from '@/hooks/useChat'
import { PRACTICE_PERSONAS, practiceScenario, type PracticePersona, type PracticeTopic } from '@/lib/personas'
import { CORRECTION_LEVELS, getCorrectionLevel, setCorrectionLevel } from '@/lib/preferences'
import type { CorrectionLevel } from '@/lib/types'
import { BottomNav } from '@/components/layout/BottomNav'

export default function PracticePage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const { startScenario } = useChatStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const [correction, setCorrection] = useState<CorrectionLevel>('light')

  useEffect(() => {
    if (!loading && !user) router.replace('/login')
  }, [user, loading, router])

  useEffect(() => { setCorrection(getCorrectionLevel()) }, [])

  function pickCorrection(level: CorrectionLevel) {
    setCorrection(level)
    setCorrectionLevel(level)
  }

  function start(p: PracticePersona, topic?: PracticeTopic) {
    const t = topic ?? p.topics[Math.floor(Math.random() * p.topics.length)]
    startScenario(practiceScenario(p, t))
    router.push('/chat')
  }

  return (
    <div className="flex flex-col h-full bg-wa-dark">
      <div className="bg-wa-dark2 border-b border-wa-border content-gutter py-4 flex-shrink-0">
        <h1 className="text-title font-bold text-white">Prática livre</h1>
        <p className="text-caption text-wa-sub mt-0.5">Converse sobre qualquer coisa, sem objetivo — só praticar.</p>
      </div>

      <div className="flex-1 scroll-area py-4 content-gutter space-y-4">
        {/* Correction level */}
        <div className="bg-wa-dark2 border border-wa-border rounded-xl p-3.5">
          <div className="text-footnote font-semibold text-white mb-2">✏️ Correções durante a conversa</div>
          <div className="grid grid-cols-3 gap-2">
            {CORRECTION_LEVELS.map(l => (
              <button
                key={l.value}
                onClick={() => pickCorrection(l.value)}
                className={`py-2 rounded-lg border text-footnote font-semibold transition-colors ${
                  correction === l.value ? 'bg-wa-green/10 border-wa-green text-wa-green' : 'bg-wa-dark3 border-wa-border text-wa-sub hover:text-white'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <p className="text-caption text-wa-sub mt-2">{CORRECTION_LEVELS.find(l => l.value === correction)?.desc}</p>
        </div>

        {/* Personas */}
        {PRACTICE_PERSONAS.map(p => {
          const open = openId === p.id
          return (
            <div key={p.id} className="bg-wa-dark2 border border-wa-border rounded-xl overflow-hidden">
              <button onClick={() => setOpenId(open ? null : p.id)} className="w-full flex items-center gap-3 p-3.5 text-left">
                <div className="w-12 h-12 rounded-full bg-wa-teal flex items-center justify-center text-headline flex-shrink-0">{p.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-white font-semibold">{p.persona.name}</div>
                  <div className="text-caption text-wa-sub">{p.persona.origin}</div>
                  <div className="text-caption text-fg-secondary mt-0.5">{p.blurb_pt}</div>
                </div>
                <span className={`text-wa-sub transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
              </button>
              {open && (
                <div className="px-3.5 pb-3.5 flex flex-wrap gap-2">
                  {p.topics.map(t => (
                    <button
                      key={t.label}
                      onClick={() => start(p, t)}
                      className="min-h-touch px-4 rounded-full bg-surface-elevated border border-line text-footnote text-fg hover:border-primary active:border-primary transition-colors"
                    >
                      {t.label_pt}
                    </button>
                  ))}
                  <button
                    onClick={() => start(p)}
                    className="min-h-touch px-4 rounded-full bg-primary/10 border border-primary text-footnote text-primary font-semibold active:bg-primary/20"
                  >
                    🎲 Surpresa
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <BottomNav active="practice" />
    </div>
  )
}
