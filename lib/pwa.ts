'use client'
import { useSyncExternalStore } from 'react'

// Android/Chrome install prompt, captured once at startup (PwaManager) and used by InstallApp
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(l => l())

export function captureInstallPrompt(e: Event) {
  e.preventDefault()
  deferred = e as InstallPromptEvent
  emit()
}

export function clearInstallPrompt() {
  deferred = null
  emit()
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  await deferred.prompt()
  const { outcome } = await deferred.userChoice
  clearInstallPrompt()
  return outcome === 'accepted'
}

export function useCanPromptInstall() {
  return useSyncExternalStore(
    cb => { listeners.add(cb); return () => listeners.delete(cb) },
    () => deferred !== null,
    () => false,
  )
}

export function isStandalone() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as unknown as { standalone?: boolean }).standalone === true
}

export function isIOS() {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}
