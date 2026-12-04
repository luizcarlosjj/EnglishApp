'use client'

export function EngagementBar({ value }: { value: number }) {
  const color = value > 70 ? 'bg-success' : value > 40 ? 'bg-warning' : 'bg-danger'
  return (
    <div className="bg-surface px-4 py-2 flex items-center gap-3 flex-shrink-0">
      <span className="text-caption text-muted whitespace-nowrap" id="eng-label">Fluência</span>
      <div className="flex-1 h-1.5 bg-surface-elevated rounded-full overflow-hidden" role="progressbar" aria-labelledby="eng-label" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-caption text-muted min-w-8 text-right">{value}%</span>
    </div>
  )
}
