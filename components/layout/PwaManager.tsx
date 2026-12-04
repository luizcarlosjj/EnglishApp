'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { captureInstallPrompt, clearInstallPrompt } from '@/lib/pwa'

// Registers the service worker (production only), offers updates and shows an offline notice.
export function PwaManager() {
  const pathname = usePathname()
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const onPrompt = (e: Event) => captureInstallPrompt(e)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', clearInstallPrompt)

    const sync = () => setOffline(!navigator.onLine)
    sync()
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)

    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      // Reload only after the user accepted an update (first install also fires controllerchange)
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!sessionStorage.getItem('sw-updating')) return
        sessionStorage.removeItem('sw-updating')
        location.reload()
      })
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(reg => {
        // Only offer an update when a previous version is already controlling the page
        const track = (sw: ServiceWorker | null) => {
          if (!sw) return
          const check = () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) setWaiting(sw) }
          check()
          sw.addEventListener('statechange', check)
        }
        track(reg.waiting)
        reg.addEventListener('updatefound', () => track(reg.installing))
        // New deploys are picked up when the app comes back to the foreground
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {})
        })
      }).catch(() => {})
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', clearInstallPrompt)
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])

  // Warm the study guides for offline use once their links are on screen
  useEffect(() => {
    if (!pathname.startsWith('/study')) return
    const t = setTimeout(() => {
      const urls = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="/study"]')).map(a => a.getAttribute('href')!)
      navigator.serviceWorker?.controller?.postMessage({ type: 'CACHE_URLS', urls: ['/study', pathname, ...urls] })
    }, 1500)
    return () => clearTimeout(t)
  }, [pathname])

  if (!waiting && !offline) return null

  return (
    <div className="fixed inset-x-0 top-0 z-toast flex justify-center px-4 pt-[calc(0.5rem+var(--safe-top))] pointer-events-none" role="status" aria-live="polite">
      <div className="pointer-events-auto max-w-md w-full bg-surface-elevated border border-line rounded-card shadow-elev-3 px-4 py-2 flex items-center gap-3">
        {waiting ? (
          <>
            <span className="flex-1 text-footnote text-fg">Nova versão disponível.</span>
            <button
              onClick={() => { sessionStorage.setItem('sw-updating', '1'); waiting.postMessage({ type: 'SKIP_WAITING' }) }}
              className="min-h-touch px-4 bg-primary text-on-primary rounded-control text-footnote font-semibold active:scale-[0.98] transition duration-fast"
            >
              Atualizar
            </button>
          </>
        ) : (
          <span className="flex-1 text-footnote text-warning py-2">📡 Você está offline — conversas precisam de internet.</span>
        )}
      </div>
    </div>
  )
}
