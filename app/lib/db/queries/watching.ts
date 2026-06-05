import { getDb, logActivity, parseJsonFields } from '../index'
import type { WatchingItem, WatchingCreate, WatchingUpdate } from '@/types'

export function getAllWatching(status?: string, q?: string): WatchingItem[] {
  const db = getDb()
  let rows
  if (q) {
    rows = db.prepare(`
      SELECT w.* FROM watching w
      JOIN watching_fts fts ON w.rowid = fts.rowid
      WHERE watching_fts MATCH ?
      ORDER BY w.added_at DESC
    `).all(q)
  } else if (status) {
    rows = db.prepare('SELECT * FROM watching WHERE status = ? ORDER BY added_at DESC').all(status)
  } else {
    rows = db.prepare('SELECT * FROM watching ORDER BY added_at DESC').all()
  }
  return (rows as Record<string, unknown>[]).map(r => parseJsonFields<WatchingItem>(r, ['tags']))
}

export function getWatchingById(id: string): WatchingItem | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM watching WHERE id = ?').get(id) as Record<string, unknown> | undefined
  if (!row) return null
  return parseJsonFields<WatchingItem>(row, ['tags'])
}

export function createWatching(data: WatchingCreate): WatchingItem {
  const db = getDb()
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(8))).toString('hex')
  const now = Math.floor(Date.now() / 1000)
  db.prepare(`
    INSERT INTO watching (id, title, url, creator, type, duration_mins, status, tags, added_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.title, data.url || null, data.creator || null, data.type || 'video', data.duration_mins || null, data.status || 'want', JSON.stringify(data.tags || []), now)
  logActivity('created', 'watching', id, data.title)
  return getWatchingById(id)!
}

export function updateWatching(id: string, data: WatchingUpdate): WatchingItem | null {
  const db = getDb()
  const existing = getWatchingById(id)
  if (!existing) return null
  const updates: string[] = []
  const values: unknown[] = []

  if (data.title !== undefined) { updates.push('title = ?'); values.push(data.title) }
  if (data.url !== undefined) { updates.push('url = ?'); values.push(data.url) }
  if (data.creator !== undefined) { updates.push('creator = ?'); values.push(data.creator) }
  if (data.type !== undefined) { updates.push('type = ?'); values.push(data.type) }
  if (data.duration_mins !== undefined) { updates.push('duration_mins = ?'); values.push(data.duration_mins) }
  if (data.status !== undefined) {
    updates.push('status = ?'); values.push(data.status)
    if (data.status === 'done') { updates.push('finished_at = ?'); values.push(Math.floor(Date.now() / 1000)) }
  }
  if (data.rating !== undefined) { updates.push('rating = ?'); values.push(data.rating) }
  if (data.notes !== undefined) { updates.push('notes = ?'); values.push(data.notes) }
  if (data.tags !== undefined) { updates.push('tags = ?'); values.push(JSON.stringify(data.tags)) }

  if (updates.length === 0) return existing
  values.push(id)
  db.prepare(`UPDATE watching SET ${updates.join(', ')} WHERE id = ?`).run(...values)
  logActivity('updated', 'watching', id, data.title || existing.title)
  return getWatchingById(id)
}

export function deleteWatching(id: string): boolean {
  const db = getDb()
  const existing = getWatchingById(id)
  if (!existing) return false
  db.prepare('DELETE FROM watching WHERE id = ?').run(id)
  logActivity('deleted', 'watching', id, existing.title)
  return true
}
