import type { Metadata, Viewport } from 'next'
import './globals.css'
import { AuthProvider } from '@/contexts/auth-context'
import { ViewportHeight } from '@/components/layout/ViewportHeight'
import { PwaManager } from '@/components/layout/PwaManager'

export const metadata: Metadata = {
  title: 'Simulador de Inglês',
  description: 'Pratique inglês em conversas reais com IA',
  applicationName: 'English',
  appleWebApp: { capable: true, title: 'English', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
  formatDetection: { telephone: false },
}

// Zoom stays enabled (WCAG). resizes-content: Android shrinks the layout when the keyboard opens.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#0D1117',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark h-full">
      <body className="bg-background text-fg">
        <ViewportHeight />
        <PwaManager />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
