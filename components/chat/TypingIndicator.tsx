export function TypingIndicator() {
  return (
    <div className="flex items-end gap-1.5 py-1" role="status" aria-label="digitando">
      <div className="bg-bubble-them rounded-control rounded-tl-none px-3.5 py-3 flex gap-1 items-center shadow-elev-1" aria-hidden="true">
        {[0, 0.2, 0.4].map((delay, i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 bg-muted rounded-full"
            style={{ animation: `bounce3 1.2s ${delay}s infinite` }}
          />
        ))}
      </div>
    </div>
  )
}
