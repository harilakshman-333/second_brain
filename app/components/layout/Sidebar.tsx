'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'
import {
  Home, FileText, LinkIcon, Users, CheckSquare,
  BookOpen, PlayCircle, Inbox, MessageCircle,
  Share2, Settings, ChevronLeft, ChevronRight, Brain
} from 'lucide-react'

const navItems = [
  { href: '/', label: 'Home', icon: Home, section: null },
  { href: '/inbox', label: 'Inbox', icon: Inbox, section: 'CAPTURE', badge: true },
  { href: '/notes', label: 'Notes', icon: FileText, section: 'MODULES' },
  { href: '/links', label: 'Links', icon: LinkIcon, section: 'MODULES' },
  { href: '/people', label: 'People', icon: Users, section: 'MODULES' },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare, section: 'MODULES' },
  { href: '/reading', label: 'Reading', icon: BookOpen, section: 'MODULES' },
  { href: '/watching', label: 'Watching', icon: PlayCircle, section: 'MODULES' },
  { href: '/graph', label: 'Graph', icon: Share2, section: 'TOOLS' },
  { href: '/chat', label: 'Chat AI', icon: MessageCircle, section: 'TOOLS' },
  { href: '/settings', label: 'Settings', icon: Settings, section: 'TOOLS' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [inboxCount, setInboxCount] = useState(0)

  useEffect(() => {
    fetch('/api/inbox')
      .then(r => r.json())
      .then(items => {
        const unprocessed = items.filter((i: { processed: boolean }) => !i.processed).length
        setInboxCount(unprocessed)
      })
      .catch(() => {})
  }, [pathname])

  let lastSection: string | null = null

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Brand */}
      <div style={{
        padding: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        borderBottom: '1px solid var(--border)',
        minHeight: '52px'
      }}>
        <Brain size={22} color="var(--accent)" />
        {!collapsed && (
          <span style={{ fontWeight: 700, fontSize: '15px', letterSpacing: '-0.02em' }}>
            Second Brain
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, overflowY: 'auto', paddingBottom: '12px' }}>
        {navItems.map((item) => {
          const showSection = item.section && item.section !== lastSection
          if (item.section) lastSection = item.section

          const isActive = pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href))

          return (
            <div key={item.href}>
              {showSection && !collapsed && (
                <div className="nav-section-label">{item.section}</div>
              )}
              <Link href={item.href} className={`nav-item ${isActive ? 'active' : ''}`}>
                <item.icon size={18} />
                {!collapsed && <span>{item.label}</span>}
                {!collapsed && item.badge && inboxCount > 0 && (
                  <span className="badge">{inboxCount}</span>
                )}
              </Link>
            </div>
          )
        })}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="btn-ghost"
        style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-end',
          gap: '6px',
          fontSize: '12px',
          color: 'var(--text-muted)',
          width: '100%',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer'
        }}
      >
        {collapsed ? <ChevronRight size={16} /> : (
          <>
            <span>Collapse</span>
            <ChevronLeft size={16} />
          </>
        )}
      </button>
    </aside>
  )
}
