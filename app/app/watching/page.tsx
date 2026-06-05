'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, X, Trash2, Loader2, Star, PlayCircle } from 'lucide-react'
import type { WatchingItem, WatchingCreate, MediaStatus } from '@/types'
import { formatRelativeTime } from '@/lib/utils'

const typeEmoji: Record<string, string> = { video: '🎬', course: '🎓', documentary: '🎥', show: '📺' }

export default function WatchingPage() {
  const [items, setItems] = useState<WatchingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')
  const [showPanel, setShowPanel] = useState(false)
  const [editingItem, setEditingItem] = useState<WatchingItem | null>(null)
  const [form, setForm] = useState<WatchingCreate>({ title: '' })
  const [saving, setSaving] = useState(false)

  const fetchItems = useCallback(async () => {
    const params = filter !== 'all' ? `?status=${filter}` : ''
    const res = await fetch(`/api/watching${params}`)
    setItems(await res.json()); setLoading(false)
  }, [filter])

  useEffect(() => { fetchItems() }, [fetchItems])

  const openNew = () => { setEditingItem(null); setForm({ title: '' }); setShowPanel(true) }
  const openEdit = (item: WatchingItem) => {
    setEditingItem(item)
    setForm({ title: item.title, url: item.url, creator: item.creator, type: item.type, duration_mins: item.duration_mins, status: item.status, tags: item.tags })
    setShowPanel(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) return; setSaving(true)
    if (editingItem) {
      await fetch(`/api/watching/${editingItem.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    } else {
      await fetch('/api/watching', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    }
    setSaving(false); setShowPanel(false); fetchItems()
  }

  const handleRating = async (id: string, rating: number) => {
    await fetch(`/api/watching/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rating }) })
    fetchItems()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this item?')) return
    await fetch(`/api/watching/${id}`, { method: 'DELETE' }); fetchItems()
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>🎬 Watching</h1>
        <div className="page-header-actions">
          <div className="tab-pills">
            {['all', 'want', 'watching', 'done'].map(s => (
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
          <div className="empty-icon">🎬</div>
          <h3>Nothing to watch yet</h3>
          <p>Track videos, courses, documentaries, and shows.</p>
          <button className="btn btn-primary" onClick={openNew}><Plus size={14} /> Add to watch list</button>
        </div>
      ) : (
        <div className="module-grid">
          {items.map(item => (
            <div key={item.id} className="card" onClick={() => openEdit(item)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ marginRight: '6px' }}>{typeEmoji[item.type] || '🎬'}</span>
                  <span style={{ fontWeight: 600, fontSize: '14px' }}>{item.title}</span>
                </div>
                <button className="btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(item.id) }} style={{ opacity: 0.5 }}>
                  <Trash2 size={13} />
                </button>
              </div>
              {item.creator && <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>by {item.creator}</div>}
              {item.duration_mins && <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{item.duration_mins} min</div>}
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div className="star-rating">
                  {[1, 2, 3, 4, 5].map(i => (
                    <Star key={i} size={16} className={`star ${i <= (item.rating || 0) ? 'filled' : ''}`}
                      fill={i <= (item.rating || 0) ? 'var(--warning)' : 'none'}
                      onClick={(e) => { e.stopPropagation(); handleRating(item.id, i) }} />
                  ))}
                </div>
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
              <span style={{ fontWeight: 600 }}>{editingItem ? 'Edit Item' : 'Add to Watch List'}</span>
              <button className="btn-ghost btn-icon" onClick={() => setShowPanel(false)}><X size={16} /></button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Title *</label>
                <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus /></div>
              <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Creator</label>
                <input className="input" value={form.creator || ''} onChange={(e) => setForm({ ...form, creator: e.target.value })} /></div>
              <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>URL</label>
                <input className="input" value={form.url || ''} onChange={(e) => setForm({ ...form, url: e.target.value })} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Type</label>
                  <select className="input" value={form.type || 'video'} onChange={(e) => setForm({ ...form, type: e.target.value as WatchingCreate['type'] })}>
                    <option value="video">Video</option><option value="course">Course</option><option value="documentary">Documentary</option><option value="show">Show</option>
                  </select></div>
                <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Status</label>
                  <select className="input" value={form.status || 'want'} onChange={(e) => setForm({ ...form, status: e.target.value as MediaStatus })}>
                    <option value="want">Want</option><option value="watching">Watching</option><option value="done">Done</option>
                  </select></div>
                <div><label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Duration (min)</label>
                  <input className="input" type="number" value={form.duration_mins || ''} onChange={(e) => setForm({ ...form, duration_mins: parseInt(e.target.value) || undefined })} /></div>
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
