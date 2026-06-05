import type { Metadata } from 'next'
import './globals.css'
import Sidebar from '@/components/layout/Sidebar'
import TopBar from '@/components/layout/TopBar'
import KeyboardShortcuts from '@/components/layout/KeyboardShortcuts'

export const metadata: Metadata = {
  title: 'Second Brain — Personal Knowledge OS',
  description: 'Self-hosted, AI-powered personal knowledge operating system',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body style={{ fontFamily: 'var(--font-sans)', minHeight: '100vh' }}>
        <div className="app-shell">
          <Sidebar />
          <div className="main-area">
            <TopBar />
            <main className="content-area">
              {children}
            </main>
          </div>
        </div>
        <KeyboardShortcuts />
      </body>
    </html>
  )
}
