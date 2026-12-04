import type { Scenario } from '@/lib/types'

export function BriefBanner({ scenario }: { scenario: Scenario }) {
  return (
    <div className="bg-surface border border-line rounded-card my-2 px-4 py-3 text-footnote leading-relaxed text-fg-secondary">
      <strong className="block mb-1 text-body text-fg">📋 {scenario.title}</strong>
      {scenario.brief}
      <div className="mt-2 text-primary italic">🎯 Objetivo: {scenario.goal}</div>
    </div>
  )
}
