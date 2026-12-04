'use client'
import { useEffect, useState } from 'react'
import { isIOS, isStandalone, promptInstall, useCanPromptInstall } from '@/lib/pwa'

// "Instalar app": native prompt on Android/Chrome, instructions on iOS Safari. Hidden once installed.
export function InstallApp() {
  const canPrompt = useCanPromptInstall()
  const [env, setEnv] = useState<{ standalone: boolean; ios: boolean } | null>(null)

  useEffect(() => { setEnv({ standalone: isStandalone(), ios: isIOS() }) }, [])

  if (!env || env.standalone) return null
  if (!canPrompt && !env.ios) return null

  return (
    <section className="bg-surface border border-line rounded-card p-4">
      <h2 className="text-body font-semibold text-fg mb-1">📲 Instalar o app</h2>
      {canPrompt ? (
        <>
          <p className="text-footnote text-muted mb-3">Abra direto da tela inicial, em tela cheia, como um app.</p>
          <button
            onClick={() => promptInstall()}
            className="w-full min-h-touch bg-primary text-on-primary rounded-control font-semibold text-body hover:bg-primary-strong active:scale-[0.98] transition duration-fast"
          >
            Instalar
          </button>
        </>
      ) : (
        <ol className="text-footnote text-fg-secondary list-decimal pl-5 space-y-1">
          <li>No Safari, toque em <strong>Compartilhar</strong> (quadrado com seta ↑).</li>
          <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
          <li>Toque em <strong>Adicionar</strong>.</li>
        </ol>
      )}
    </section>
  )
}
