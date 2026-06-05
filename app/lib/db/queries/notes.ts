import { getDb, logActivity, parseJsonFields } from '../index'
import type { Note, NoteCreate, NoteUpdate } from '@/types'

export function getAllNotes(q?: string, tags?: string): Note[] {
  const db = getDb()
  let rows
  if (q) {
    rows = db.prepare(`
      SELECT n.* FROM notes n
      JOIN notes_fts fts ON n.rowid = fts.rowid
      WHERE notes_fts MATCH ?
      ORDER BY n.created_at DESC
    `).all(q)
  } else if (tags) {
    rows = db.prepare(`
      SELECT * FROM notes WHERE tags LIKE ? ORDER BY created_at DESC
    `).all(`%${tags}%`)
  } else {
    rows = db.prepare('SELECT * FROM notes ORDER BY created_at DESC').all()
  }
  return (rows as Record<string, unknown>[]).map(r => parseJsonFields<Note>(r, ['tags', 'links']))
}

export function getNoteById(id: string): Note | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as Record<string, unknown> | undefined
  if (!row) return null
  return parseJsonFields<Note>(row, ['tags', 'links'])
}

export function createNote(data: NoteCreate): Note {
  const db = getDb()
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(8))).toString('hex')
  const now = Math.floor(Date.now() / 1000)
  db.prepare(`
    INSERT INTO notes (id, title, body, source, tags, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.title, data.body || '', data.source || null, JSON.stringify(data.tags || []), now, now)
  logActivity('created', 'notes', id, data.title)
  return getNoteById(id)!
}

export function updateNote(id: string, data: NoteUpdate): Note | null {
  const db = getDb()
  const existing = getNoteById(id)
  if (!existing) return null

  const now = Math.floor(Date.now() / 1000)
  const updates: string[] = []
  const values: unknown[] = []

  if (data.title !== undefined) { updates.push('title = ?'); values.push(data.title) }
  if (data.body !== undefined) { updates.push('body = ?'); values.push(data.body) }
  if (data.source !== undefined) { updates.push('source = ?'); values.push(data.source) }
  if (data.tags !== undefined) { updates.push('tags = ?'); values.push(JSON.stringify(data.tags)) }
  if (data.links !== undefined) { updates.push('links = ?'); values.push(JSON.stringify(data.links)) }
  if (data.ai_summary !== undefined) { updates.push('ai_summary = ?'); values.push(data.ai_summary) }

  updates.push('updated_at = ?')
  values.push(now)
  values.push(id)

  db.prepare(`UPDATE notes SET ${updates.join(', ')} WHERE id = ?`).run(...values)
  logActivity('updated', 'notes', id, data.title || existing.title)
  return getNoteById(id)
}

export function deleteNote(id: string): boolean {
  const db = getDb()
  const existing = getNoteById(id)
  if (!existing) return false
  db.prepare('DELETE FROM notes WHERE id = ?').run(id)
  logActivity('deleted', 'notes', id, existing.title)
  return true
}
