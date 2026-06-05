'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Search, X, Trash2, ExternalLink, Loader2, Globe } from 'lucide-react'
import type { Link, LinkCreate } from '@/types'
import { formatRelativeTime } from '@/lib/utils'

const statusCycle = ['unread', 'read', 'archived'] as const

export default function LinksPage() {
  const [links, setLinks] = useState<Link[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<string>('all')
  const [showPanel, setShowPanel] = useState(false)
  const [form, setForm] = useState<LinkCreate>({ url: '' })
  const [saving, setSaving] = useState(false)

  const fetchLinks = useCallback(async () => {
    const params = new URLSearchParams()
    if (search) params.set('q', search)
    if (filter !== 'all') params.set('status', filter)
    const res = await fetch(`/api/links?${params}`)
    setLinks(await res.json())
    setLoading(false)
  }, [search, filter])

  useEffect(() => { fetchLinks() }, [fetchLinks])

  const handleSave = async () => {
    if (!form.url?.trim()) return
    setSaving(true)
    await fetch('/api/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false)
    setShowPanel(false)
    setForm({ url: '' })
    fetchLinks()
  }

  const cycleStatus = async (link: Link) => {
    const currentIdx = statusCycle.indexOf(link.status)
    const nextStatus = statusCycle[(currentIdx + 1) % statusCycle.length]
    await fetch(`/api/links/${link.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    })
    fetchLinks()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this link?')) return
    await fetch(`/api/links/${id}`, { method: 'DELETE' })
    fetchLinks()
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>🔗 Links</h1>
        <div className="page-header-actions">
          <div className="tab-pills">
            {['all', 'unread', 'read', 'archived'].map(s => (
              <button key={s} className={`tab-pill ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={() => setShowPanel(true)}>
            <Plus size={14} /> Add Link
          </button>
        </div>
      </div>

      {loading ? (
        <div className="module-grid">
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: '120px' }} />)}
        </div>
      ) : links.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔗</div>
          <h3>No links yet</h3>
          <p>Save and organise your bookmarks here.</p>
          <button className="btn btn-primary" onClick={() => setShowPanel(true)}><Plus size={14} /> Add your first link</button>
        </div>
      ) : (
        <div className="module-grid">
          {links.map(link => (
            <div key={link.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                  {link.favicon_url ? (
                    <img src={link.favicon_url} alt="" width={16} height={16} style={{ borderRadius: '2px', flexShrink: 0 }} />
                  ) : (
                    <Globe size={16} style={{ color: 'var(--color-links)', flexShrink: 0 }} />
                  )}
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)',
                      textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {link.title || link.url}
                    <ExternalLink size={11} style={{ marginLeft: '4px', opacity: 0.5 }} />
                  </a>
                </div>
                <button className="btn-ghost btn-icon btn-sm" onClick={() => handleDelete(link.id)} style={{ opacity: 0.5, flexShrink: 0 }}>
                  <Trash2 size={13} />
                </button>
              </div>
              {link.domain && <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{link.domain}</div>}
              {link.ai_summary && <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '6px', lineHeight: 1.4 }}>{link.ai_summary}</p>}
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {link.tags.slice(0, 3).map(t => <span key={t} className="tag">{t}</span>)}
                  {link.category && <span className="tag" style={{ background: 'rgba(14,165,233,0.15)', color: 'var(--color-links)' }}>{link.category}</span>}
                </div>
                <button className={`status-badge status-${link.status}`} onClick={() => cycleStatus(link)}>
                  {link.status}
                </button>
              </div>
              <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>{formatRelativeTime(link.created_at)}</div>
            </div>
          ))}
        </div>
      )}

      {showPanel && (
        <>
          <div className="panel-overlay" onClick={() => setShowPanel(false)} />
          <div className="panel slide-in">
            <div className="panel-header">
              <span style={{ fontWeight: 600 }}>Add Link</span>
              <button className="btn-ghost btn-icon" onClick={() => setShowPanel(false)}><X size={16} /></button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>URL</label>
                <input className="input" placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} autoFocus />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Title (optional)</label>
                <input className="input" placeholder="Page title" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Description (optional)</label>
                <textarea className="input" placeholder="Brief description" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                <button className="btn btn-secondary" onClick={() => setShowPanel(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.url?.trim()}>
                  {saving ? <Loader2 size={14} className="pulse" /> : null} Save Link
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
