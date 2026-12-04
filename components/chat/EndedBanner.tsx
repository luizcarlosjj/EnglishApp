export function EndedBanner({ onEvaluate }: { onEvaluate: () => void }) {
  return (
    <div className="bg-surface text-fg text-center px-4 pt-3 pb-[calc(0.625rem+var(--safe-bottom))] text-footnote border-t border-line flex-shrink-0">
      Conversa encerrada.
      <br />
      <button
        onClick={onEvaluate}
        className="bg-primary text-on-primary min-h-touch px-6 rounded-control text-body font-semibold mt-2 inline-flex items-center hover:bg-primary-strong active:scale-[0.98] transition duration-fast"
      >
        Ver minha avaliação →
      </button>
    </div>
  )
}
