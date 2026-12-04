'use client'
import type { Scenario } from '@/lib/types'
import { LEVEL_PT } from '@/lib/utils'
import { BottomSheet } from '@/components/ui/bottom-sheet'

interface Props {
  scenario: Scenario
  onStart: () => void
  onClose: () => void
}

const levelColors: Record<string, string> = {
  beginner: 'bg-success/15 text-success',
  intermediate: 'bg-warning/15 text-warning',
  challenging: 'bg-danger/15 text-danger',
}

export function BriefModal({ scenario: s, onStart, onClose }: Props) {
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={s.title_pt}
      hideTitle
      footer={
        <div className="flex gap-3">
          <button onClick={onClose} className="min-h-touch px-5 bg-surface-elevated text-fg-secondary rounded-control text-body hover:bg-background active:bg-background transition-colors duration-fast">
            Cancelar
          </button>
          <button onClick={onStart} className="flex-1 min-h-touch bg-primary text-on-primary rounded-control font-semibold text-body hover:bg-primary-strong active:scale-[0.98] transition duration-fast">
            Iniciar conversa →
          </button>
        </div>
      }
    >
      <div className="text-center text-5xl mb-2" aria-hidden="true">{s.emoji}</div>
      <h2 className="text-title text-fg mb-0.5">{s.title_pt}</h2>
      <p lang="en" className="text-muted text-footnote italic mb-3">{s.title}</p>
      <p className="text-fg-secondary text-body mb-4 leading-relaxed">{s.brief_pt}</p>
      <div className="bg-surface-elevated rounded-control px-4 py-3 text-body text-fg-secondary mb-4">
        <strong className="text-primary">Seu objetivo:</strong> <span lang="en">{s.goal}</span>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <span className={`px-2.5 py-0.5 rounded-full text-caption font-bold uppercase tracking-wide ${levelColors[s.level]}`}>
          {LEVEL_PT[s.level]}
        </span>
        <span className="text-footnote text-muted">{s.cefr} · {s.persona.name} ({s.persona.origin})</span>
      </div>
    </BottomSheet>
  )
}
