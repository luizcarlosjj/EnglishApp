'use client'
import { useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'

interface Props {
  open: boolean
  onClose: () => void
  title: React.ReactNode
  /** Visually hidden title (still announced) when the sheet renders its own heading */
  hideTitle?: boolean
  /** Taller sheet for long content (e.g. session details) */
  tall?: boolean
  footer?: React.ReactNode
  children: React.ReactNode
}

const DRAG_CLOSE_PX = 96

// Bottom sheet on Radix Dialog: focus trap, Esc, role=dialog, scroll lock come from Radix.
// Drag the handle/header down to close. Content scrolls inside; footer stays at thumb reach.
export function BottomSheet({ open, onClose, title, hideTitle, tall, footer, children }: Props) {
  const [dragY, setDragY] = useState(0)
  const start = useRef<number | null>(null)

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    start.current = e.clientY
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (start.current !== null) setDragY(Math.max(0, e.clientY - start.current))
  }
  const onPointerUp = () => {
    if (start.current === null) return
    start.current = null
    if (dragY > DRAG_CLOSE_PX) onClose()
    setDragY(0)
  }

  return (
    <Dialog.Root open={open} onOpenChange={o => { if (!o) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-sheet bg-black/70" style={{ animation: 'fadeIn var(--dur-base) var(--ease-standard)' }} />
        <Dialog.Content
          aria-describedby={undefined}
          className={`fixed inset-x-0 bottom-0 z-sheet mx-auto w-full max-w-lg flex flex-col bg-surface rounded-t-sheet shadow-elev-3 border-t border-line outline-none ${
            tall ? 'h-[92%]' : 'max-h-[90%]'
          }`}
          style={{
            animation: 'slideUp var(--dur-slow) var(--ease-emphasized)',
            transform: dragY ? `translateY(${dragY}px)` : undefined,
            transition: dragY ? undefined : 'transform var(--dur-base) var(--ease-standard)',
          }}
        >
          <div
            className="flex-shrink-0 pt-2 pb-1 px-2 touch-none cursor-grab"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="mx-auto mb-1 h-1.5 w-10 rounded-full bg-line" aria-hidden="true" />
            <div className="flex items-center gap-2 pl-3">
              <Dialog.Title className={hideTitle ? 'sr-only' : 'flex-1 min-w-0 text-title text-fg'}>{title}</Dialog.Title>
              {hideTitle && <div className="flex-1" />}
              <Dialog.Close
                aria-label="Fechar"
                className="min-w-touch min-h-touch flex items-center justify-center rounded-full text-muted hover:text-fg hover:bg-white/10 active:bg-white/15 transition-colors duration-fast"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-5 h-5" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              </Dialog.Close>
            </div>
          </div>

          <div className="flex-1 min-h-0 scroll-area px-5 pb-4">{children}</div>

          {footer && (
            <div className="flex-shrink-0 border-t border-line px-5 pt-3 pb-[calc(0.75rem+var(--safe-bottom))]">{footer}</div>
          )}
          {!footer && <div className="flex-shrink-0 pb-safe" />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
