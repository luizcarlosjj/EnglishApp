'use client'
import { useEffect } from 'react'

// Keeps the app shell exactly the size of the *visible* viewport. iOS Safari ignores
// interactive-widget and only shrinks the visual viewport when the keyboard opens, so the
// chat input would end up behind it; body follows visualViewport height/offset instead.
export function ViewportHeight() {
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const root = document.documentElement
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (vv.scale > 1.01) return   // pinch-zoom, not the keyboard — leave the layout alone
        root.style.setProperty('--app-height', `${vv.height}px`)
        root.style.setProperty('--app-offset', `${vv.offsetTop}px`)
      })
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      cancelAnimationFrame(frame)
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])
  return null
}
