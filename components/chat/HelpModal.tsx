'use client'
import { useState } from 'react'
import type { Scenario, HelpSuggestion } from '@/lib/types'
import { requestHelp } from '@/lib/api'
import { BottomSheet } from '@/components/ui/bottom-sheet'

interface Props {
  scenario: Scenario
  token: string
  onClose: () => void
  onSelect: (text: string) => void
  onHelpUsed: () => void
}

export function HelpModal({ scenario, token, onClose, onSelect, onHelpUsed }: Props) {
  const [input, setInput] = useState('')
  const [suggestions, setSuggestions] = useState<HelpSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleTranslate() {
    if (!input.trim()) return
    setLoading(true)
    setError('')
    setSuggestions([])
    try {
      setSuggestions(await requestHelp(scenario.code, input.trim(), token))
      onHelpUsed()
    } catch {
      setError('Erro ao buscar sugestões. Tente novamente.')
    }
    setLoading(false)
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title="💡 Como digo em inglês…?"
      footer={
        <button
          onClick={handleTranslate}
          disabled={loading || !input.trim()}
          className="w-full min-h-touch bg-primary text-on-primary rounded-control font-semibold text-body hover:bg-primary-strong active:scale-[0.98] transition duration-fast disabled:opacity-50"
        >
          {loading ? 'Buscando…' : 'Traduzir →'}
        </button>
      }
    >
      <p className="text-muted text-footnote mb-3">Digite em português o que quer dizer. Vou te dar opções naturais em inglês.</p>
      <textarea
        value={input}
        onChange={e => {
          setInput(e.target.value)
          const el = e.target
          el.style.height = 'auto'
          el.style.height = el.scrollHeight + 'px'
        }}
        placeholder="Ex: quero dizer que não consigo comparecer amanhã…"
        rows={2}
        aria-label="O que você quer dizer, em português"
        className="w-full bg-surface-elevated border border-line rounded-control px-4 py-3 text-fg text-base resize-none outline-none focus:border-primary placeholder-muted"
      />
      <div aria-live="polite">
        {loading && <p className="text-muted text-footnote py-2">Buscando sugestões…</p>}
        {error && <p className="text-danger text-footnote py-1" role="alert">{error}</p>}
      </div>
      {suggestions.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {suggestions.map((s, i) => (
            <li key={i}>
              <button
                onClick={() => onSelect(s.text)}
                className="w-full text-left bg-surface-elevated border border-transparent hover:border-primary active:border-primary rounded-control p-3 transition-colors duration-fast"
              >
                <div lang="en" className="text-fg font-medium text-body [overflow-wrap:anywhere]">{i + 1}. &ldquo;{s.text}&rdquo;</div>
                {s.note && <div className="text-muted text-footnote mt-1">{s.note}</div>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </BottomSheet>
  )
}
