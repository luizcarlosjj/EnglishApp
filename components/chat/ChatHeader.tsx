'use client'
import { useEffect, useRef, useState } from 'react'
import type { Scenario } from '@/lib/types'

interface Props {
  scenario: Scenario
  isTyping: boolean
  ended: boolean
  onBack: () => void
  onToggleEngagement: () => void
  onFinish: () => void
  ttsEnabled?: boolean
  onToggleTTS?: () => void
  onRestart?: () => void
  onCall?: () => void
  engagementVisible?: boolean
}

const iconBtn = 'min-w-touch min-h-touch flex items-center justify-center rounded-full text-fg transition-colors duration-fast hover:bg-white/10 active:bg-white/20'

export function ChatHeader({ scenario, isTyping, ended, onBack, onToggleEngagement, onFinish, ttsEnabled, onToggleTTS, onRestart, onCall, engagementVisible }: Props) {
  const status = ended ? 'conversa encerrada' : isTyping ? 'digitando…' : 'online'
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [menuOpen])

  const pick = (fn?: () => void) => () => { setMenuOpen(false); fn?.() }

  return (
    <header className="bg-surface pl-1 pr-2 py-1 flex items-center gap-1 flex-shrink-0 z-header">
      <button onClick={onBack} aria-label="Voltar" className={iconBtn}>
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
      </button>
      <div className="w-10 h-10 rounded-full bg-primary-strong flex items-center justify-center text-body-lg flex-shrink-0" aria-hidden="true">
        {scenario.emoji}
      </div>
      <div className="flex-1 min-w-0 ml-1.5">
        <div className="text-fg font-semibold text-body leading-tight truncate">{scenario.persona.name}</div>
        <div className="text-fg/70 text-caption">{status}</div>
      </div>

      {onCall && !ended && (
        <button onClick={onCall} aria-label="Ligar (voz ao vivo)" className={iconBtn}>
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
            <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>
          </svg>
        </button>
      )}

      {!ended && (
        <button
          onClick={onFinish}
          className="min-h-touch px-3 text-footnote font-semibold text-fg bg-white/15 hover:bg-white/25 active:bg-white/30 rounded-control transition-colors duration-fast"
        >
          Terminar
        </button>
      )}

      <div ref={menuRef} className="relative">
        <button
          onClick={() => setMenuOpen(o => !o)}
          aria-label="Mais opções"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className={iconBtn}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
            <circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>
          </svg>
        </button>
        {menuOpen && (
          <div role="menu" className="absolute right-0 top-full mt-1 w-60 bg-surface-elevated border border-line rounded-card shadow-elev-3 py-1 z-modal">
            <MenuItem onClick={pick(onToggleEngagement)} label={engagementVisible ? 'Esconder fluência' : 'Mostrar fluência'} />
            {onToggleTTS && (
              <MenuItem onClick={pick(onToggleTTS)} label={ttsEnabled ? 'Desativar leitura em voz alta' : 'Ler mensagens em voz alta'} />
            )}
            {onRestart && <MenuItem onClick={pick(onRestart)} label="Reiniciar conversa" danger />}
          </div>
        )}
      </div>
    </header>
  )
}

function MenuItem({ onClick, label, danger }: { onClick: () => void; label: string; danger?: boolean }) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={`w-full min-h-touch px-4 text-left text-body hover:bg-white/5 active:bg-white/10 transition-colors duration-fast ${danger ? 'text-danger' : 'text-fg'}`}
    >
      {label}
    </button>
  )
}
