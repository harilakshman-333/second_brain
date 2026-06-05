import { getDb, logActivity, parseJsonFields } from '../index'
import type { ReadingItem, ReadingCreate, ReadingUpdate } from '@/types'

export function getAllReading(status?: string, q?: string): ReadingItem[] {
  const db = getDb()
  let rows
  if (q) {
    rows = db.prepare(`
      SELECT r.* FROM reading r
      JOIN reading_fts fts ON r.rowid = fts.rowid
      WHERE reading_fts MATCH ?
      ORDER BY r.added_at DESC
    `).all(q)
  } else if (status) {
    rows = db.prepare('SELECT * FROM reading WHERE status = ? ORDER BY added_at DESC').all(status)
  } else {
    rows = db.prepare('SELECT * FROM reading ORDER BY added_at DESC').all()
  }
  return (rows as Record<string, unknown>[]).map(r => parseJsonFields<ReadingItem>(r, ['tags']))
}

export function getReadingById(id: string): ReadingItem | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM reading WHERE id = ?').get(id) as Record<string, unknown> | undefined
  if (!row) return null
  return parseJsonFields<ReadingItem>(row, ['tags'])
}

export function createReading(data: ReadingCreate): ReadingItem {
  const db = getDb()
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(8))).toString('hex')
  const now = Math.floor(Date.now() / 1000)
  db.prepare(`
    INSERT INTO reading (id, title, url, author, type, status, tags, added_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.title, data.url || null, data.author || null, data.type || 'article', data.status || 'want', JSON.stringify(data.tags || []), now)
  logActivity('created', 'reading', id, data.title)
  return getReadingById(id)!
}

export function updateReading(id: string, data: ReadingUpdate): ReadingItem | null {
  const db = getDb()
  const existing = getReadingById(id)
  if (!existing) return null
  const updates: string[] = []
  const values: unknown[] = []

  if (data.title !== undefined) { updates.push('title = ?'); values.push(data.title) }
  if (data.url !== undefined) { updates.push('url = ?'); values.push(data.url) }
  if (data.author !== undefined) { updates.push('author = ?'); values.push(data.author) }
  if (data.type !== undefined) { updates.push('type = ?'); values.push(data.type) }
  if (data.status !== undefined) {
    updates.push('status = ?'); values.push(data.status)
    if (data.status === 'done') { updates.push('finished_at = ?'); values.push(Math.floor(Date.now() / 1000)) }
  }
  if (data.rating !== undefined) { updates.push('rating = ?'); values.push(data.rating) }
  if (data.notes !== undefined) { updates.push('notes = ?'); values.push(data.notes) }
  if (data.tags !== undefined) { updates.push('tags = ?'); values.push(JSON.stringify(data.tags)) }
  if (data.ai_summary !== undefined) { updates.push('ai_summary = ?'); values.push(data.ai_summary) }

  if (updates.length === 0) return existing
  values.push(id)
  db.prepare(`UPDATE reading SET ${updates.join(', ')} WHERE id = ?`).run(...values)
  logActivity('updated', 'reading', id, data.title || existing.title)
  return getReadingById(id)
}

export function deleteReading(id: string): boolean {
  const db = getDb()
  const existing = getReadingById(id)
  if (!existing) return false
  db.prepare('DELETE FROM reading WHERE id = ?').run(id)
  logActivity('deleted', 'reading', id, existing.title)
  return true
}
