'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, X, FileText, LinkIcon, Users, CheckSquare, BookOpen, PlayCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { SearchResults } from '@/types'

const moduleIcons: Record<string, React.ElementType> = {
  notes: FileText, links: LinkIcon, people: Users,
  tasks: CheckSquare, reading: BookOpen, watching: PlayCircle,
}

const moduleColors: Record<string, string> = {
  notes: 'var(--color-notes)', links: 'var(--color-links)', people: 'var(--color-people)',
  tasks: 'var(--color-tasks)', reading: 'var(--color-reading)', watching: 'var(--color-watching)',
}

export default function SearchModal({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  useEffect(() => {
    inputRef.current?.focus()
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    if (!query.trim()) { setResults(null); return }
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        setResults(await res.json())
      } catch { setResults(null) }
      setLoading(false)
    }, 250)
    return () => clearTimeout(timer)
  }, [query])

  const handleClick = (type: string, id: string) => {
    router.push(`/${type}`)
    onClose()
  }

  const allResults = results ? [
    ...results.notes.map(r => ({ ...r, type: 'notes' as const })),
    ...results.links.map(r => ({ ...r, type: 'links' as const })),
    ...results.people.map(r => ({ ...r, type: 'people' as const })),
    ...results.tasks.map(r => ({ ...r, type: 'tasks' as const })),
    ...results.reading.map(r => ({ ...r, type: 'reading' as const })),
    ...results.watching.map(r => ({ ...r, type: 'watching' as const })),
  ] : []

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid var(--border)' }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search everything…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1, background: 'transparent', border: 'none', outline: 'none',
              color: 'var(--text-primary)', fontSize: '15px', fontFamily: 'var(--font-sans)'
            }}
          />
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={14} /></button>
        </div>

        <div style={{ maxHeight: '400px', overflowY: 'auto', padding: '8px' }}>
          {loading && <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>Searching…</div>}
          {!loading && query && allResults.length === 0 && (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>No results found</div>
          )}
          {!loading && allResults.map((item) => {
            const Icon = moduleIcons[item.type] || FileText
            return (
              <button
                key={`${item.type}-${item.id}`}
                onClick={() => handleClick(item.type, item.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px',
                  width: '100%', textAlign: 'left', background: 'transparent', border: 'none',
                  cursor: 'pointer', borderRadius: '8px', color: 'var(--text-primary)',
                  fontSize: '13px', fontFamily: 'var(--font-sans)',
                  transition: 'background 0.1s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-tertiary)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <Icon size={16} style={{ color: moduleColors[item.type], flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                  {item.excerpt && <div style={{ fontSize: '11px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.excerpt}</div>}
                </div>
                <span style={{ fontSize: '10px', color: moduleColors[item.type], textTransform: 'uppercase', fontWeight: 600 }}>{item.type}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
