'use client'
import { memo, useEffect, useState } from 'react'
import type { Message } from '@/lib/types'

interface Props {
  message: Message
  onSpeak?: (text: string) => void
}

// memo: typing in the input re-renders the chat page, not every bubble
export const MessageBubble = memo(function MessageBubble({ message, onSpeak }: Props) {
  const [tick, setTick] = useState<'single' | 'double' | 'read'>('single')

  useEffect(() => {
    if (message.role !== 'user') return
    const t1 = setTimeout(() => setTick('double'), 1000)
    const t2 = setTimeout(() => setTick('read'), 3000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [message.role])

  const isSent = message.role === 'user'

  return (
    <div className={`flex flex-col my-0.5 ${isSent ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[80%] sm:max-w-[70%] px-3 py-1.5 text-body leading-snug [overflow-wrap:anywhere] shadow-elev-1 ${
          isSent
            ? 'bg-bubble-me text-bubble-me-text rounded-control rounded-tr-none'
            : 'bg-bubble-them text-fg rounded-control rounded-tl-none'
        }`}
      >
        <span lang="en" className="whitespace-pre-wrap">{message.content}</span>
        {isSent && (
          <div className="flex items-center justify-end gap-1 mt-0.5">
            <span className="text-caption text-muted">{message.time}</span>
            <span aria-hidden="true" className={`text-caption ${tick === 'read' ? 'text-info' : 'text-muted'}`}>
              {tick === 'single' ? '✓' : '✓✓'}
            </span>
          </div>
        )}
        {!isSent && (
          <div className="flex items-center justify-between gap-2 mt-0.5">
            {onSpeak ? (
              <button
                onClick={() => onSpeak(message.content)}
                className="-ml-2 -my-1.5 w-9 h-9 flex items-center justify-center rounded-full text-muted hover:text-primary active:bg-white/10 transition-colors duration-fast"
                aria-label="Ouvir mensagem"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                </svg>
              </button>
            ) : <span />}
            <span className="text-caption text-muted">{message.time}</span>
          </div>
        )}
      </div>
      {isSent && message.fixes?.map((f, i) => (
        <div key={i} lang="en" className="max-w-[80%] sm:max-w-[70%] mt-1 px-3 py-2 rounded-control bg-warning/10 border border-warning/30 text-footnote leading-snug [overflow-wrap:anywhere]">
          <span className="text-danger line-through decoration-danger/70">{f.wrong}</span>
          <span className="text-muted" aria-label="corrigido para"> → </span>
          <span className="text-success font-medium">{f.right}</span>
          {f.note && <div lang="pt-BR" className="text-warning/90 mt-0.5">💡 {f.note}</div>}
        </div>
      ))}
    </div>
  )
})
