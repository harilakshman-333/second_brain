'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function KeyboardShortcuts() {
  const router = useRouter()

  useEffect(() => {
    let gPressed = false
    let gTimeout: NodeJS.Timeout | null = null

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      const target = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (target.contentEditable === 'true') return

      // Ctrl+K — Quick Capture
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        document.dispatchEvent(new CustomEvent('open-capture'))
        return
      }

      // Ctrl+Shift+F — Global Search
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'F') {
        e.preventDefault()
        document.dispatchEvent(new CustomEvent('open-search'))
        return
      }

      // Ctrl+/ — Toggle chat
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault()
        document.dispatchEvent(new CustomEvent('toggle-chat'))
        return
      }

      // G then X navigation
      if (e.key === 'g' && !gPressed) {
        gPressed = true
        if (gTimeout) clearTimeout(gTimeout)
        gTimeout = setTimeout(() => { gPressed = false }, 500)
        return
      }

      if (gPressed) {
        gPressed = false
        const routes: Record<string, string> = {
          h: '/', n: '/notes', l: '/links', p: '/people',
          t: '/tasks', r: '/reading', w: '/watching',
        }
        if (routes[e.key]) {
          e.preventDefault()
          router.push(routes[e.key])
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [router])

  return null
}
