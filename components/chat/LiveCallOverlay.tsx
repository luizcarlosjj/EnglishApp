'use client'
import type { Scenario } from '@/lib/types'
import type { CallStatus } from '@/hooks/useLiveCall'

interface Props {
  scenario: Scenario
  status: CallStatus
  error: string
  elapsed: number
  muted: boolean
  caption: { role: 'user' | 'assistant'; text: string } | null
  onToggleMute: () => void
  onHangUp: () => void
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function LiveCallOverlay({ scenario, status, error, elapsed, muted, caption, onToggleMute, onHangUp }: Props) {
  const label = status === 'connecting' ? 'chamando…' : status === 'error' ? error : mmss(elapsed)

  return (
    <div role="dialog" aria-modal="true" aria-label={`Chamada de voz com ${scenario.persona.name}`} className="absolute inset-0 z-call bg-background flex flex-col items-center justify-between pt-14 pb-[calc(3.5rem+var(--safe-bottom))] px-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="text-caption text-wa-sub uppercase tracking-wide">🔒 Chamada de voz</div>
        <div className={`w-28 h-28 rounded-full bg-wa-teal flex items-center justify-center text-5xl ${status === 'connecting' ? 'animate-pulse' : ''}`}>
          {scenario.emoji}
        </div>
        <div className="text-white text-headline font-semibold">{scenario.persona.name}</div>
        <div className={`text-footnote ${status === 'error' ? 'text-danger' : 'text-wa-sub'}`}>{label}</div>
      </div>

      <div className="min-h-20 w-full max-w-sm text-center" aria-live="polite">
        {caption && (
          <p lang="en" className={`text-body leading-relaxed ${caption.role === 'user' ? 'text-primary' : 'text-fg'}`}>
            {caption.role === 'user' ? 'Você: ' : ''}{caption.text}
          </p>
        )}
      </div>

      <div className="flex items-center gap-10">
        {status === 'live' && (
          <button
            onClick={onToggleMute}
            aria-label={muted ? 'Ativar microfone' : 'Silenciar microfone'}
            aria-pressed={muted}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${muted ? 'bg-white text-wa-dark' : 'bg-white/15 text-white'}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
              <rect x="9" y="2" width="6" height="12" rx="3"/>
              <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>
              {muted && <line x1="3" y1="3" x2="21" y2="21"/>}
            </svg>
          </button>
        )}
        <button
          onClick={onHangUp}
          aria-label={status === 'error' ? 'Fechar' : 'Desligar'}
          className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 rotate-[135deg]">
            <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>
          </svg>
        </button>
      </div>
    </div>
  )
}
