'use client'
import type { Session } from '@/lib/types'
import { findScenario } from '@/lib/personas'
import { formatDate, SCORE_LABELS } from '@/lib/utils'
import { BottomSheet } from '@/components/ui/bottom-sheet'

function scoreText(n: number) {
  if (n >= 75) return 'text-success'
  if (n >= 50) return 'text-warning'
  return 'text-danger'
}

// Sub-scores (ev.notas) are on a 1-5 scale
function subScoreColor(n: number) {
  if (n >= 4) return 'bg-success'
  if (n >= 3) return 'bg-warning'
  return 'bg-danger'
}

function subScoreText(n: number) {
  if (n >= 4) return 'text-success'
  if (n >= 3) return 'text-warning'
  return 'text-danger'
}

function ScoreBar({ label, value, max = 5 }: { label: string; value: number; max?: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className="flex items-center gap-2">
      <span className="text-caption text-wa-sub w-28 flex-shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-wa-dark3 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${subScoreColor(value)}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-caption font-semibold w-8 text-right ${subScoreText(value)}`}>{value}/{max}</span>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-wa-border pt-4">
      <h3 className="text-caption font-semibold text-wa-sub uppercase tracking-widest mb-3">{title}</h3>
      {children}
    </div>
  )
}

interface Props {
  session: Session
  onClose: () => void
}

export function SessionDetailModal({ session, onClose }: Props) {
  const ev = session.evaluation
  const sc = findScenario(session.scenario_code)

  return (
    <BottomSheet open onClose={onClose} tall title={<>{sc?.emoji || '💬'} {sc?.title_pt || session.scenario_code}</>}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 -mt-1">
          <span className="text-body text-muted">{formatDate(session.created_at)}</span>
          {ev?.nota_geral != null && (
            <span className={`text-title font-bold ${scoreText(ev.nota_geral)}`}>
              {ev.nota_geral}<span className="text-caption text-muted font-normal">/100</span>
            </span>
          )}
        </div>
        {!ev && (
          <div className="text-center text-wa-sub text-body py-10">Sem avaliação para esta sessão.</div>
        )}

        {ev && (
          <>
            {/* Objective + level */}
            <div className="flex gap-3">
              <div className={`flex-1 rounded-xl p-3 border text-body font-medium text-center ${
                ev.objetivo_alcancado ? 'bg-success/15 border-success/40 text-success' : 'bg-warning/15 border-warning/40 text-warning'
              }`}>
                {ev.objetivo_alcancado ? '🎯 Objetivo alcançado' : '😅 Objetivo não alcançado'}
              </div>
              {ev.nivel_estimado && (
                <div className="flex-1 bg-wa-dark2 border border-wa-border rounded-xl p-3 text-body text-center">
                  <div className="text-wa-sub text-caption uppercase tracking-widest">Nível</div>
                  <div className="text-white font-bold">{ev.nivel_estimado}</div>
                </div>
              )}
            </div>

            {/* Summary */}
            {ev.resumo && (
              <Section title="Resumo">
                <p className="text-body text-fg-secondary leading-relaxed">{ev.resumo}</p>
              </Section>
            )}

            {/* Sub-scores */}
            {ev.notas && (
              <Section title="Notas por categoria">
                <div className="flex flex-col gap-2.5">
                  {(Object.entries(ev.notas) as [string, number][]).map(([key, val]) => (
                    <ScoreBar key={key} label={SCORE_LABELS[key] || key} value={val} />
                  ))}
                </div>
              </Section>
            )}

            {/* Strengths */}
            {ev.pontos_fortes?.length > 0 && (
              <Section title="Pontos fortes">
                <ul className="space-y-1.5">
                  {ev.pontos_fortes.map((p, i) => (
                    <li key={i} className="flex gap-2 text-body text-fg-secondary">
                      <span className="text-success flex-shrink-0">✓</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {/* Improvements */}
            {ev.melhorias?.length > 0 && (
              <Section title="O que melhorar">
                <ul className="space-y-1.5">
                  {ev.melhorias.map((p, i) => (
                    <li key={i} className="flex gap-2 text-body text-fg-secondary">
                      <span className="text-warning flex-shrink-0">→</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {/* Corrections */}
            {ev.correcoes?.length > 0 && (
              <Section title="Correções">
                <div className="flex flex-col gap-3">
                  {ev.correcoes.map((c, i) => (
                    <div key={i} className="bg-wa-dark2 rounded-xl p-3 border border-wa-border">
                      <div className="flex items-start gap-2 mb-1.5 flex-wrap">
                        <span className="text-caption bg-danger/15 text-danger px-2 py-0.5 rounded line-through">{c.original}</span>
                        <span className="text-wa-sub text-caption">→</span>
                        <span className="text-caption bg-success/15 text-success px-2 py-0.5 rounded">{c.corrigido}</span>
                      </div>
                      <p className="text-caption text-wa-sub leading-relaxed">{c.explicacao}</p>
                      {c.tipo && (
                        <span className="inline-block mt-1.5 text-caption text-wa-teal border border-wa-teal/30 rounded px-1.5 py-0.5">{c.tipo}</span>
                      )}
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {/* Natural alternatives */}
            {ev.jeito_mais_natural?.length > 0 && (
              <Section title="Jeito mais natural">
                <div className="flex flex-col gap-2">
                  {ev.jeito_mais_natural.map((n, i) => (
                    <div key={i} className="flex items-start gap-2 text-body flex-wrap">
                      <span className="text-muted line-through">{n.original}</span>
                      <span className="text-wa-sub">→</span>
                      <span className="text-wa-green font-medium">{n.nativo_diria}</span>
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {/* Vocabulary */}
            {(ev.vocab_usado?.length > 0 || ev.vocab_sugerido?.length > 0) && (
              <Section title="Vocabulário">
                {ev.vocab_usado?.length > 0 && (
                  <div className="mb-3">
                    <div className="text-caption text-wa-sub mb-1.5">Usado na conversa</div>
                    <div className="flex flex-wrap gap-1.5">
                      {ev.vocab_usado.map((w, i) => (
                        <span key={i} className="text-caption bg-wa-dark3 border border-wa-border text-fg-secondary px-2 py-0.5 rounded-full">{w}</span>
                      ))}
                    </div>
                  </div>
                )}
                {ev.vocab_sugerido?.length > 0 && (
                  <div>
                    <div className="text-caption text-wa-sub mb-1.5">Para aprender a seguir</div>
                    <div className="flex flex-wrap gap-1.5">
                      {ev.vocab_sugerido.map((w, i) => (
                        <span key={i} className="text-caption bg-wa-teal/10 border border-wa-teal/30 text-wa-teal px-2 py-0.5 rounded-full">{w}</span>
                      ))}
                    </div>
                  </div>
                )}
              </Section>
            )}

            {/* Ideal conversation */}
            {ev.conversa_ideal && (
              <Section title="Como seria a conversa ideal">
                <p className="text-body text-fg-secondary leading-relaxed italic">{ev.conversa_ideal}</p>
              </Section>
            )}
          </>
        )}

      </div>
    </BottomSheet>
  )
}
