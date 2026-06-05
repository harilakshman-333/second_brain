import { getDb, logActivity, parseJsonFields } from '../index'
import type { Person, PersonCreate, PersonUpdate } from '@/types'

export function getAllPeople(q?: string): Person[] {
  const db = getDb()
  let rows
  if (q) {
    rows = db.prepare(`
      SELECT p.* FROM people p
      JOIN people_fts fts ON p.rowid = fts.rowid
      WHERE people_fts MATCH ?
      ORDER BY p.name ASC
    `).all(q)
  } else {
    rows = db.prepare('SELECT * FROM people ORDER BY name ASC').all()
  }
  return (rows as Record<string, unknown>[]).map(r => parseJsonFields<Person>(r, ['tags']))
}

export function getPersonById(id: string): Person | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM people WHERE id = ?').get(id) as Record<string, unknown> | undefined
  if (!row) return null
  return parseJsonFields<Person>(row, ['tags'])
}

export function createPerson(data: PersonCreate): Person {
  const db = getDb()
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(8))).toString('hex')
  const now = Math.floor(Date.now() / 1000)
  db.prepare(`
    INSERT INTO people (id, name, photo_url, email, company, role, how_we_met, notes, tags, last_contact_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.name, data.photo_url || null, data.email || null, data.company || null, data.role || null, data.how_we_met || null, data.notes || '', JSON.stringify(data.tags || []), data.last_contact_at || null, now, now)
  logActivity('created', 'people', id, data.name)
  return getPersonById(id)!
}

export function updatePerson(id: string, data: PersonUpdate): Person | null {
  const db = getDb()
  const existing = getPersonById(id)
  if (!existing) return null
  const now = Math.floor(Date.now() / 1000)
  const updates: string[] = []
  const values: unknown[] = []

  if (data.name !== undefined) { updates.push('name = ?'); values.push(data.name) }
  if (data.photo_url !== undefined) { updates.push('photo_url = ?'); values.push(data.photo_url) }
  if (data.email !== undefined) { updates.push('email = ?'); values.push(data.email) }
  if (data.company !== undefined) { updates.push('company = ?'); values.push(data.company) }
  if (data.role !== undefined) { updates.push('role = ?'); values.push(data.role) }
  if (data.how_we_met !== undefined) { updates.push('how_we_met = ?'); values.push(data.how_we_met) }
  if (data.notes !== undefined) { updates.push('notes = ?'); values.push(data.notes) }
  if (data.tags !== undefined) { updates.push('tags = ?'); values.push(JSON.stringify(data.tags)) }
  if (data.last_contact_at !== undefined) { updates.push('last_contact_at = ?'); values.push(data.last_contact_at) }
  updates.push('updated_at = ?'); values.push(now)
  values.push(id)

  db.prepare(`UPDATE people SET ${updates.join(', ')} WHERE id = ?`).run(...values)
  logActivity('updated', 'people', id, data.name || existing.name)
  return getPersonById(id)
}

export function deletePerson(id: string): boolean {
  const db = getDb()
  const existing = getPersonById(id)
  if (!existing) return false
  db.prepare('DELETE FROM people WHERE id = ?').run(id)
  logActivity('deleted', 'people', id, existing.name)
  return true
}
