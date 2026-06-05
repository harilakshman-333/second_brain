'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, X, Trash2, Loader2, Star } from 'lucide-react'
import type { ReadingItem, ReadingCreate, MediaStatus } from '@/types'
import { formatRelativeTime } from '@/lib/utils'

const typeEmoji: Record<string, string> = { book: '📕', article: '📄', paper: '📑', newsletter: '📰' }

function StarRating({ rating, onChange }: { rating: number; onChange: (r: number) => void }) {
  return (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={16} className={`star ${i <= rating ? 'filled' : ''}`}
          fill={i <= rating ? 'var(--warning)' : 'none'}
          onClick={(e) => { e.stopPropagation(); onChange(i) }} />
      ))}
    </div>
  )
}

export default function ReadingPage() {
  const [items, setItems] = useState<ReadingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')
  const [showPanel, setShowPanel] = useState(false)
  const [editingItem, setEditingItem] = useState<ReadingItem | null>(null)
  const [form, setForm] = useState<ReadingCreate>({ title: '' })
  const [saving, setSaving] = useState(false)

  const fetchItems = useCallback(async () => {
    const params = filter !== 'all' ? `?status=${filter}` : ''
    const res = await fetch(`/api/reading${params}`)
    setItems(await res.json()); setLoading(false)
  }, [filter])

  useEffect(() => { fetchItems() }, [fetchItems])

  const openNew = () => { setEditingItem(null); setForm({ title: '' }); setShowPanel(true) }
  const openEdit = (item: ReadingItem) => {
    setEditingItem(item)
    setForm({ title: item.title, url: item.url, author: item.author, type: item.type, status: item.status, tags: item.tags })
    setShowPanel(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) return; setSaving(true)
    if (editingItem) {
      await fetch(`/api/reading/${editingItem.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    } else {
      await fetch('/api/reading', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    }
    setSaving(false); setShowPanel(false); fetchItems()
  }

  const handleRating = async (id: string, rating: number) => {
    await fetch(`/api/reading/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rating }) })
    fetchItems()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this item?')) return
    await fetch(`/api/reading/${id}`, { method: 'DELETE' }); fetchItems()
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>📖 Reading</h1>
        <div className="page-header-actions">
          <div className="tab-pills">
            {['all', 'want', 'reading', 'done'].map(s => (
              <button key={s} className={`tab-pill ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
                {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={openNew}><Plus size={14} /> Add</button>
        </div>
      </div>

      {loading ? (
        <div className="module-grid">{[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: '130px' }} />)}</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📖</div>
          <h3>Nothing to read yet</h3>
          <p>Track books, articles, papers, and newsletters.</p>
          <button className="btn btn-primary" onClick={openNew}><Plus size={14} /> Add to reading list</button>
        </div>
      ) : (
        <div className="module-grid">
          {items.map(item => (
            <div key={item.id} className="card" onClick={() => openEdit(item)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ marginRight: '6px' }}>{typeEmoji[item.type] || '📄'}</span>
                  <span style={{ fontWeight: 600, fontSize: '14px' }}>{item.title}</span>
                </div>
                <button className="btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(item.id) }} style={{ opacity: 0.5 }}>
                  <Trash2 size={13} />
                </button>
              </div>
              {item.author && <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>by {item.author}</div>}
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <StarRating rating={item.rating || 0} onChange={(r) => handleRating(item.id, r)} />
                <span className={`status-badge status-${item.status}`}>{item.status}</span>
              </div>
              <div style={{ marginTop: '8px', display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                {item.tags.slice(0, 3).map(t => <span key={t} className="tag">{t}</span>)}
              </div>
              <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>{formatRelativeTime(item.added_at)}</div>
            </div>
          ))}
        </div>
      )}

      {showPanel && (
        <>
          <div className="panel-overlay" onClick={() => setShowPanel(false)} />
          <div className="panel slide-in">
            <div className="panel-header">
              <span style={{ fontWeight: 600 }}>{editingItem ? 'Edit Item' : 'Add to Reading List'}</span>
              <button className="btn-ghost btn-icon" onClick={() => setShowPanel(false)}><X size={16} /></button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Title *</label>
                <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus /></div>
              <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Author</label>
                <input className="input" value={form.author || ''} onChange={(e) => setForm({ ...form, author: e.target.value })} /></div>
              <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>URL</label>
                <input className="input" value={form.url || ''} onChange={(e) => setForm({ ...form, url: e.target.value })} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Type</label>
                  <select className="input" value={form.type || 'article'} onChange={(e) => setForm({ ...form, type: e.target.value as ReadingCreate['type'] })}>
                    <option value="article">Article</option><option value="book">Book</option><option value="paper">Paper</option><option value="newsletter">Newsletter</option>
                  </select></div>
                <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Status</label>
                  <select className="input" value={form.status || 'want'} onChange={(e) => setForm({ ...form, status: e.target.value as MediaStatus })}>
                    <option value="want">Want</option><option value="reading">Reading</option><option value="done">Done</option>
                  </select></div>
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                <button className="btn btn-secondary" onClick={() => setShowPanel(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.title.trim()}>
                  {saving ? <Loader2 size={14} className="pulse" /> : null} Save
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
