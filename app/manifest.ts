import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Simulador de Inglês',
    short_name: 'English',
    description: 'Pratique inglês em conversas reais com IA',
    id: '/',
    start_url: '/scenarios',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0D1117',
    theme_color: '#0D1117',
    lang: 'pt-BR',
    categories: ['education'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
