'use client'
import { useEffect, useRef } from 'react'

interface Props {
  value: string
  onChange: (v: string) => void
  onSend: () => void
  onHelp: () => void
  disabled: boolean
  isListening?: boolean
  onMicToggle?: () => void
  showMic?: boolean
}

export function ChatInputArea({ value, onChange, onSend, onHelp, disabled, isListening, onMicToggle, showMic }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function handleInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    onChange(e.target.value)
    const el = e.target
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 100) + 'px'
  }

  // Textarea shrinks back after sending (value cleared by the parent)
  useEffect(() => {
    if (!value && textareaRef.current) textareaRef.current.style.height = 'auto'
  }, [value])

  // Desktop: Enter sends, Shift+Enter breaks the line. Touch: Enter breaks the line, ➤ sends (like WhatsApp).
  function handleKeyDown(e: React.KeyboardEvent) {
    const touch = window.matchMedia('(pointer: coarse)').matches
    if (e.key === 'Enter' && !e.shiftKey && !touch && !e.nativeEvent.isComposing) {
      e.preventDefault()
      onSend()
    }
  }

  return (
    <div className="bg-surface border-t border-line px-2 pt-2 pb-[calc(0.5rem+var(--safe-bottom))] flex items-center gap-2 flex-shrink-0">
      <button onClick={onHelp} aria-label="Como digo em inglês…?" className="w-11 h-11 bg-surface-elevated border border-line rounded-full flex items-center justify-center text-body-lg hover:bg-background active:bg-background transition-colors duration-fast flex-shrink-0">
        💡
      </button>
      <div className="flex-1 min-w-0 bg-surface-elevated rounded-3xl flex items-center px-4 py-2 border border-line focus-within:border-primary/60 transition-colors duration-fast">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Digite uma mensagem…"
          rows={1}
          lang="en"
          enterKeyHint="enter"
          aria-label="Mensagem"
          disabled={disabled}
          className="flex-1 min-w-0 border-none outline-none text-body bg-transparent resize-none max-h-28 text-fg placeholder-muted disabled:opacity-50 focus-visible:outline-none"
        />
      </div>
      {showMic && (
        <button
          onClick={onMicToggle}
          disabled={disabled && !isListening}
          aria-label={isListening ? 'Parar gravação' : 'Falar em inglês'}
          aria-pressed={isListening}
          className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
            isListening
              ? 'bg-danger hover:bg-red-600 animate-pulse'
              : 'bg-surface-elevated border border-line hover:bg-background active:bg-background'
          } disabled:opacity-40`}
        >
          {isListening ? (
            <svg viewBox="0 0 24 24" fill="white" className="w-4 h-4" aria-hidden="true">
              <rect x="6" y="6" width="12" height="12" rx="2"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-muted" aria-hidden="true">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/>
              <line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          )}
        </button>
      )}
      <button
        onClick={onSend}
        disabled={disabled || !value.trim()}
        aria-label="Enviar"
        className="w-11 h-11 bg-primary text-on-primary rounded-full flex items-center justify-center flex-shrink-0 hover:bg-primary-strong active:scale-95 transition duration-fast disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
      </button>
    </div>
  )
}
