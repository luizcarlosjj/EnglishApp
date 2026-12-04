'use client'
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
}

export function ChatHeader({ scenario, isTyping, ended, onBack, onToggleEngagement, onFinish, ttsEnabled, onToggleTTS, onRestart, onCall }: Props) {
  const status = ended ? 'conversa encerrada' : isTyping ? 'digitando…' : 'online'

  return (
    <div className="bg-wa-header px-3.5 py-2.5 flex items-center gap-2.5 flex-shrink-0 z-10">
      <button onClick={onBack} className="text-white p-1">
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
      </button>
      <div className="w-10 h-10 rounded-full bg-wa-teal flex items-center justify-center text-lg flex-shrink-0">
        {scenario.emoji}
      </div>
      <div className="flex-1">
        <div className="text-white font-semibold text-base leading-tight">{scenario.persona.name}</div>
        <div className="text-white/70 text-xs">{status}</div>
      </div>
      {onCall && !ended && (
        <button onClick={onCall} title="Ligar (voz ao vivo)" className="text-white p-1.5 hover:bg-white/10 rounded-full transition-colors">
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
            <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>
          </svg>
        </button>
      )}
      {onToggleTTS && (
        <button
          onClick={onToggleTTS}
          title={ttsEnabled ? 'Desativar leitura em voz alta' : 'Ativar leitura em voz alta'}
          className={`p-1.5 rounded-full transition-colors ${ttsEnabled ? 'text-wa-green bg-wa-green/20' : 'text-white hover:bg-white/10'}`}
        >
          {ttsEnabled ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
              <line x1="23" y1="9" x2="17" y2="15"/>
              <line x1="17" y1="9" x2="23" y2="15"/>
            </svg>
          )}
        </button>
      )}
      <button onClick={onToggleEngagement} className="text-white p-1.5 hover:bg-white/10 rounded-full transition-colors">
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>
      </button>
      {onRestart && (
        <button onClick={onRestart} title="Reiniciar conversa" className="text-white p-1.5 hover:bg-white/10 rounded-full transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
          </svg>
        </button>
      )}
      {!ended && (
        <button onClick={onFinish} className="text-white text-xs px-2.5 py-1.5 bg-white/20 hover:bg-white/30 rounded-md transition-colors">
          ✓ Terminar
        </button>
      )}
    </div>
  )
}
