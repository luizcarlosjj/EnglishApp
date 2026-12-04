// Server component on purpose: no page-specific JS, so it renders even with nothing cached but the shell.
export default function OfflinePage() {
  return (
    <main className="flex flex-col items-center justify-center h-full gap-4 px-8 text-center bg-background">
      <div className="text-display" aria-hidden="true">📡</div>
      <h1 className="text-headline text-fg">Você está offline</h1>
      <p className="text-body text-muted max-w-xs">
        As conversas precisam de internet. Os guias da aba Estudar que você já abriu continuam disponíveis.
      </p>
      <div className="flex flex-col gap-3 w-full max-w-xs mt-2">
        <a
          href="/scenarios"
          className="min-h-touch flex items-center justify-center bg-primary text-on-primary rounded-control font-semibold text-body active:scale-[0.98] transition duration-fast"
        >
          Tentar de novo
        </a>
        <a href="/study" className="min-h-touch flex items-center justify-center rounded-control border border-line text-fg text-body active:bg-white/5">
          Abrir Estudar
        </a>
      </div>
    </main>
  )
}
