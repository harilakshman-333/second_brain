'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Search, X, Trash2, Loader2, FileText } from 'lucide-react'
import type { Note, NoteCreate } from '@/types'
import { formatRelativeTime } from '@/lib/utils'

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showPanel, setShowPanel] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [form, setForm] = useState<NoteCreate>({ title: '', body: '' })
  const [saving, setSaving] = useState(false)
  const [tagInput, setTagInput] = useState('')

  const fetchNotes = useCallback(async () => {
    const res = await fetch(`/api/notes${search ? `?q=${encodeURIComponent(search)}` : ''}`)
    setNotes(await res.json())
    setLoading(false)
  }, [search])

  useEffect(() => { fetchNotes() }, [fetchNotes])

  const openNew = () => {
    setEditingNote(null)
    setForm({ title: '', body: '', tags: [] })
    setShowPanel(true)
  }

  const openEdit = (note: Note) => {
    setEditingNote(note)
    setForm({ title: note.title, body: note.body, tags: note.tags })
    setShowPanel(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) return
    setSaving(true)

    if (editingNote) {
      const res = await fetch(`/api/notes/${editingNote.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        // Auto-tag in background
        fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: 'autoTag', content: `${form.title} ${form.body}` }),
        }).then(r => r.json()).then(data => {
          if (data.result && Array.isArray(data.result)) {
            fetch(`/api/notes/${editingNote.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ tags: [...new Set([...(form.tags || []), ...data.result])] }),
            }).then(() => fetchNotes())
          }
        }).catch(() => {})
      }
    } else {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        const newNote = await res.json()
        // Auto-tag in background
        fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: 'autoTag', content: `${form.title} ${form.body}` }),
        }).then(r => r.json()).then(data => {
          if (data.result && Array.isArray(data.result)) {
            fetch(`/api/notes/${newNote.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ tags: data.result }),
            }).then(() => fetchNotes())
          }
        }).catch(() => {})
      }
    }

    setSaving(false)
    setShowPanel(false)
    fetchNotes()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this note?')) return
    await fetch(`/api/notes/${id}`, { method: 'DELETE' })
    fetchNotes()
  }

  const addTag = () => {
    if (tagInput.trim() && !(form.tags || []).includes(tagInput.trim())) {
      setForm({ ...form, tags: [...(form.tags || []), tagInput.trim().toLowerCase()] })
      setTagInput('')
    }
  }

  const removeTag = (tag: string) => {
    setForm({ ...form, tags: (form.tags || []).filter(t => t !== tag) })
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>📝 Notes</h1>
        <div className="page-header-actions">
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="input"
              placeholder="Search notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '32px', width: '240px' }}
            />
          </div>
          <button className="btn btn-primary" onClick={openNew}>
            <Plus size={14} /> New Note
          </button>
        </div>
      </div>

      {loading ? (
        <div className="module-grid">
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: '140px' }} />)}
        </div>
      ) : notes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📝</div>
          <h3>Your brain is empty here</h3>
          <p>Start capturing ideas, concepts, and highlights.</p>
          <button className="btn btn-primary" onClick={openNew}><Plus size={14} /> Add your first note</button>
        </div>
      ) : (
        <div className="module-grid">
          {notes.map(note => (
            <div key={note.id} className="card" onClick={() => openEdit(note)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 600, lineHeight: 1.3, flex: 1 }}>{note.title}</h3>
                <button
                  className="btn-ghost btn-icon btn-sm"
                  onClick={(e) => { e.stopPropagation(); handleDelete(note.id) }}
                  style={{ flexShrink: 0, opacity: 0.5 }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
              {note.body && (
                <p style={{
                  fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px',
                  overflow: 'hidden', textOverflow: 'ellipsis',
                  display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' as const,
                  lineHeight: 1.5
                }}>
                  {note.body.slice(0, 200)}
                </p>
              )}
              <div style={{ marginTop: '10px', display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                {note.tags.slice(0, 4).map(tag => (
                  <span key={tag} className="tag">{tag}</span>
                ))}
                {note.tags.length > 4 && <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>+{note.tags.length - 4}</span>}
              </div>
              <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
                {formatRelativeTime(note.created_at)}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Panel */}
      {showPanel && (
        <>
          <div className="panel-overlay" onClick={() => setShowPanel(false)} />
          <div className="panel slide-in">
            <div className="panel-header">
              <span style={{ fontWeight: 600 }}>{editingNote ? 'Edit Note' : 'New Note'}</span>
              <button className="btn-ghost btn-icon" onClick={() => setShowPanel(false)}><X size={16} /></button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Title</label>
                <input
                  className="input"
                  placeholder="Note title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  autoFocus
                />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Content (Markdown)</label>
                <textarea
                  className="input"
                  placeholder="Write your note here… Markdown is supported."
                  value={form.body || ''}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  style={{ minHeight: '200px', fontFamily: 'var(--font-mono)', fontSize: '13px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Tags</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '8px' }}>
                  {(form.tags || []).map(tag => (
                    <span key={tag} className="tag tag-removable" onClick={() => removeTag(tag)}>
                      {tag} ×
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    className="input"
                    placeholder="Add tag…"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
                  />
                  <button className="btn btn-secondary btn-sm" onClick={addTag}>Add</button>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Source URL (optional)</label>
                <input
                  className="input"
                  placeholder="https://..."
                  value={form.source || ''}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                />
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                <button className="btn btn-secondary" onClick={() => setShowPanel(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.title.trim()}>
                  {saving ? <Loader2 size={14} className="pulse" /> : null}
                  {editingNote ? 'Save Changes' : 'Create Note'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
