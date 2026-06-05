import { getDb, logActivity, parseJsonFields } from '../index'
import type { Link, LinkCreate, LinkUpdate } from '@/types'

export function getAllLinks(q?: string, status?: string, tags?: string): Link[] {
  const db = getDb()
  let sql = 'SELECT * FROM links'
  const conditions: string[] = []
  const values: unknown[] = []

  if (status) { conditions.push('status = ?'); values.push(status) }
  if (tags) { conditions.push('tags LIKE ?'); values.push(`%${tags}%`) }
  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ')
  sql += ' ORDER BY created_at DESC'

  let rows
  if (q) {
    rows = db.prepare(`
      SELECT l.* FROM links l
      JOIN links_fts fts ON l.rowid = fts.rowid
      WHERE links_fts MATCH ?
      ORDER BY l.created_at DESC
    `).all(q)
  } else {
    rows = db.prepare(sql).all(...values)
  }
  return (rows as Record<string, unknown>[]).map(r => parseJsonFields<Link>(r, ['tags']))
}

export function getLinkById(id: string): Link | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM links WHERE id = ?').get(id) as Record<string, unknown> | undefined
  if (!row) return null
  return parseJsonFields<Link>(row, ['tags'])
}

export function createLink(data: LinkCreate & Partial<Link>): Link {
  const db = getDb()
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(8))).toString('hex')
  const now = Math.floor(Date.now() / 1000)
  db.prepare(`
    INSERT INTO links (id, url, title, description, ai_summary, category, tags, favicon_url, domain, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, data.url, data.title || null, data.description || null,
    data.ai_summary || null, data.category || null,
    JSON.stringify(data.tags || []),
    data.favicon_url || null, data.domain || null,
    data.status || 'unread', now
  )
  logActivity('created', 'links', id, data.title || data.url)
  return getLinkById(id)!
}

export function updateLink(id: string, data: LinkUpdate): Link | null {
  const db = getDb()
  const existing = getLinkById(id)
  if (!existing) return null

  const updates: string[] = []
  const values: unknown[] = []

  if (data.url !== undefined) { updates.push('url = ?'); values.push(data.url) }
  if (data.title !== undefined) { updates.push('title = ?'); values.push(data.title) }
  if (data.description !== undefined) { updates.push('description = ?'); values.push(data.description) }
  if (data.status !== undefined) { updates.push('status = ?'); values.push(data.status) }
  if (data.ai_summary !== undefined) { updates.push('ai_summary = ?'); values.push(data.ai_summary) }
  if (data.category !== undefined) { updates.push('category = ?'); values.push(data.category) }
  if (data.tags !== undefined) { updates.push('tags = ?'); values.push(JSON.stringify(data.tags)) }
  if (data.favicon_url !== undefined) { updates.push('favicon_url = ?'); values.push(data.favicon_url) }
  if (data.domain !== undefined) { updates.push('domain = ?'); values.push(data.domain) }
  if (data.read_at !== undefined) { updates.push('read_at = ?'); values.push(data.read_at) }

  if (updates.length === 0) return existing
  values.push(id)
  db.prepare(`UPDATE links SET ${updates.join(', ')} WHERE id = ?`).run(...values)
  logActivity('updated', 'links', id, data.title || existing.title || existing.url)
  return getLinkById(id)
}

export function deleteLink(id: string): boolean {
  const db = getDb()
  const existing = getLinkById(id)
  if (!existing) return false
  db.prepare('DELETE FROM links WHERE id = ?').run(id)
  logActivity('deleted', 'links', id, existing.title || existing.url)
  return true
}
