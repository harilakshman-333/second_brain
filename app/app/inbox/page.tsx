'use client'

import { useEffect, useState } from 'react'
import { Inbox as InboxIcon, Trash2, ArrowRight, FileText, LinkIcon, CheckSquare } from 'lucide-react'
import type { InboxItem } from '@/types'
import { formatRelativeTime, isUrl } from '@/lib/utils'

export default function InboxPage() {
  const [items, setItems] = useState<InboxItem[]>([])
  const [loading, setLoading] = useState(true)

  const fetchItems = async () => {
    const res = await fetch('/api/inbox')
    setItems(await res.json())
    setLoading(false)
  }

  useEffect(() => { fetchItems() }, [])

  const moveToModule = async (item: InboxItem, module: string) => {
    if (module === 'notes') {
      await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: item.content.slice(0, 100), body: item.content }) })
    } else if (module === 'links' && isUrl(item.content.trim())) {
      await fetch('/api/links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: item.content.trim() }) })
    } else if (module === 'tasks') {
      await fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: item.content.slice(0, 100) }) })
    }
    await fetch('/api/inbox', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: item.id }) })
    fetchItems()
  }

  const handleDelete = async (id: string) => {
    await fetch('/api/inbox', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    fetchItems()
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>📥 Inbox</h1>
        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{items.length} item{items.length !== 1 ? 's' : ''}</span>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: '60px' }} />)}
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📥</div>
          <h3>Inbox is empty</h3>
          <p>Captured items will appear here for processing. Use Ctrl+K to quick capture.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {items.map(item => (
            <div key={item.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'default' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.content}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', gap: '8px' }}>
                  <span>{formatRelativeTime(item.created_at)}</span>
                  {item.type && <span className="tag">{item.type}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => moveToModule(item, 'notes')} title="Move to Notes">
                  <FileText size={13} /> Note
                </button>
                {isUrl(item.content.trim()) && (
                  <button className="btn btn-ghost btn-sm" onClick={() => moveToModule(item, 'links')} title="Move to Links">
                    <LinkIcon size={13} /> Link
                  </button>
                )}
                <button className="btn btn-ghost btn-sm" onClick={() => moveToModule(item, 'tasks')} title="Move to Tasks">
                  <CheckSquare size={13} /> Task
                </button>
                <button className="btn-ghost btn-icon btn-sm" onClick={() => handleDelete(item.id)} style={{ color: 'var(--danger)' }}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
