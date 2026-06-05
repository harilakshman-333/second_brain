'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, X, Trash2, Loader2, User } from 'lucide-react'
import type { Person, PersonCreate } from '@/types'
import { formatRelativeTime } from '@/lib/utils'

export default function PeoplePage() {
  const [people, setPeople] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [showPanel, setShowPanel] = useState(false)
  const [editingPerson, setEditingPerson] = useState<Person | null>(null)
  const [form, setForm] = useState<PersonCreate>({ name: '' })
  const [saving, setSaving] = useState(false)

  const fetchPeople = useCallback(async () => {
    const res = await fetch('/api/people')
    setPeople(await res.json())
    setLoading(false)
  }, [])

  useEffect(() => { fetchPeople() }, [fetchPeople])

  const openNew = () => { setEditingPerson(null); setForm({ name: '' }); setShowPanel(true) }
  const openEdit = (p: Person) => {
    setEditingPerson(p)
    setForm({ name: p.name, email: p.email, company: p.company, role: p.role, how_we_met: p.how_we_met, notes: p.notes, tags: p.tags })
    setShowPanel(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    if (editingPerson) {
      await fetch(`/api/people/${editingPerson.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    } else {
      await fetch('/api/people', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    }
    setSaving(false); setShowPanel(false); fetchPeople()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this person?')) return
    await fetch(`/api/people/${id}`, { method: 'DELETE' }); fetchPeople()
  }

  const getContactColor = (lastContact?: number) => {
    if (!lastContact) return 'var(--text-muted)'
    const days = (Date.now() / 1000 - lastContact) / 86400
    if (days > 30) return 'var(--danger)'
    if (days > 14) return 'var(--warning)'
    return 'var(--success)'
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>👤 People</h1>
        <button className="btn btn-primary" onClick={openNew}><Plus size={14} /> Add Person</button>
      </div>

      {loading ? (
        <div className="module-grid">{[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: '120px' }} />)}</div>
      ) : people.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👤</div>
          <h3>No people yet</h3>
          <p>Keep track of the people you know and your relationships.</p>
          <button className="btn btn-primary" onClick={openNew}><Plus size={14} /> Add someone</button>
        </div>
      ) : (
        <div className="module-grid">
          {people.map(p => (
            <div key={p.id} className="card" onClick={() => openEdit(p)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '50%', background: 'var(--accent-muted)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)',
                  fontWeight: 700, fontSize: '15px', flexShrink: 0
                }}>
                  {p.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '14px' }}>{p.name}</div>
                  {(p.role || p.company) && (
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {p.role}{p.role && p.company && ' · '}{p.company}
                    </div>
                  )}
                </div>
                <button className="btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(p.id) }} style={{ opacity: 0.5 }}>
                  <Trash2 size={13} />
                </button>
              </div>
              {p.how_we_met && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>Met: {p.how_we_met}</div>}
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {p.tags.slice(0, 3).map(t => <span key={t} className="tag">{t}</span>)}
                </div>
                {p.last_contact_at && (
                  <span style={{ fontSize: '11px', color: getContactColor(p.last_contact_at) }}>
                    {formatRelativeTime(p.last_contact_at)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showPanel && (
        <>
          <div className="panel-overlay" onClick={() => setShowPanel(false)} />
          <div className="panel slide-in">
            <div className="panel-header">
              <span style={{ fontWeight: 600 }}>{editingPerson ? 'Edit Person' : 'New Person'}</span>
              <button className="btn-ghost btn-icon" onClick={() => setShowPanel(false)}><X size={16} /></button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Name *</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Company</label>
                  <input className="input" value={form.company || ''} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Role</label>
                  <input className="input" value={form.role || ''} onChange={(e) => setForm({ ...form, role: e.target.value })} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Email</label>
                <input className="input" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>How we met</label>
                <input className="input" value={form.how_we_met || ''} onChange={(e) => setForm({ ...form, how_we_met: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Notes</label>
                <textarea className="input" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ minHeight: '100px' }} />
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                <button className="btn btn-secondary" onClick={() => setShowPanel(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name.trim()}>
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
