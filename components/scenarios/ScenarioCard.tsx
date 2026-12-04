'use client'
import type { Scenario } from '@/lib/types'
import { LEVEL_PT } from '@/lib/utils'

const levelColors: Record<string, string> = {
  beginner: 'bg-success/15 text-success',
  intermediate: 'bg-warning/15 text-warning',
  challenging: 'bg-danger/15 text-danger',
}

interface Props {
  scenario: Scenario
  onClick: () => void
  isFavorite?: boolean
  onToggleFavorite?: (e: React.MouseEvent) => void
}

export function ScenarioCard({ scenario, onClick, isFavorite, onToggleFavorite }: Props) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } }}
      className="bg-surface hover:bg-surface-elevated active:bg-surface-elevated border border-line hover:border-primary/40 rounded-card p-4 cursor-pointer flex gap-3 items-start transition-colors duration-fast"
    >
      <span className="text-4xl leading-none flex-shrink-0 mt-0.5" aria-hidden="true">{scenario.emoji}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="font-bold text-body mb-0.5 text-fg">{scenario.title_pt}</div>
          {onToggleFavorite && (
            <button
              onClick={onToggleFavorite}
              onKeyDown={e => e.stopPropagation()}
              className="flex-shrink-0 w-11 h-11 -mt-3 -mr-3 flex items-center justify-center rounded-full text-muted hover:text-warning active:bg-white/10 transition-colors duration-fast"
              aria-label={isFavorite ? 'Remover favorito' : 'Adicionar favorito'}
              aria-pressed={isFavorite}
            >
              {isFavorite
                ? <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-warning" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
              }
            </button>
          )}
        </div>
        <div className="text-wa-sub text-caption mb-1.5 italic">{scenario.title}</div>
        <div className="text-muted text-caption leading-relaxed line-clamp-2">{scenario.brief_pt}</div>
        <div className="flex gap-2 mt-2 items-center flex-wrap">
          <span className={`px-2 py-0.5 rounded-full text-caption font-bold uppercase tracking-wide ${levelColors[scenario.level]}`}>
            {LEVEL_PT[scenario.level]}
          </span>
          <span className="text-caption text-wa-sub font-semibold">{scenario.cefr}</span>
        </div>
      </div>
    </div>
  )
}
