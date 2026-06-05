import { getDb } from '../index'
import type { SearchResult, SearchResults } from '@/types'

export function globalSearch(query: string): SearchResults {
  const db = getDb()
  const results: SearchResults = {
    notes: [], links: [], people: [], tasks: [], reading: [], watching: [], total: 0
  }

  // Sanitize FTS query — wrap in quotes if it has special chars
  const ftsQuery = query.replace(/[^\w\s]/g, '').trim()
  if (!ftsQuery) return results

  const ftsMatch = `"${ftsQuery}"*`

  try {
    const noteRows = db.prepare(`
      SELECT n.id, n.title, n.body as excerpt, n.tags FROM notes n
      JOIN notes_fts ON n.rowid = notes_fts.rowid
      WHERE notes_fts MATCH ? LIMIT 10
    `).all(ftsMatch) as Array<{ id: string; title: string; excerpt: string; tags: string }>
    results.notes = noteRows.map(r => ({
      ...r, type: 'notes' as const,
      excerpt: (r.excerpt || '').slice(0, 150),
      tags: JSON.parse(r.tags || '[]')
    }))
  } catch { /* FTS may fail on empty table */ }

  try {
    const linkRows = db.prepare(`
      SELECT l.id, l.title, l.description as excerpt, l.tags FROM links l
      JOIN links_fts ON l.rowid = links_fts.rowid
      WHERE links_fts MATCH ? LIMIT 10
    `).all(ftsMatch) as Array<{ id: string; title: string; excerpt: string; tags: string }>
    results.links = linkRows.map(r => ({
      ...r, type: 'links' as const,
      title: r.title || '',
      excerpt: (r.excerpt || '').slice(0, 150),
      tags: JSON.parse(r.tags || '[]')
    }))
  } catch { /* */ }

  try {
    const peopleRows = db.prepare(`
      SELECT p.id, p.name as title, p.company as excerpt, p.tags FROM people p
      JOIN people_fts ON p.rowid = people_fts.rowid
      WHERE people_fts MATCH ? LIMIT 10
    `).all(ftsMatch) as Array<{ id: string; title: string; excerpt: string; tags: string }>
    results.people = peopleRows.map(r => ({
      ...r, type: 'people' as const,
      excerpt: r.excerpt || '',
      tags: JSON.parse(r.tags || '[]')
    }))
  } catch { /* */ }

  try {
    const taskRows = db.prepare(`
      SELECT t.id, t.title, t.description as excerpt, t.tags FROM tasks t
      JOIN tasks_fts ON t.rowid = tasks_fts.rowid
      WHERE tasks_fts MATCH ? LIMIT 10
    `).all(ftsMatch) as Array<{ id: string; title: string; excerpt: string; tags: string }>
    results.tasks = taskRows.map(r => ({
      ...r, type: 'tasks' as const,
      excerpt: (r.excerpt || '').slice(0, 150),
      tags: JSON.parse(r.tags || '[]')
    }))
  } catch { /* */ }

  try {
    const readRows = db.prepare(`
      SELECT r.id, r.title, r.author as excerpt, r.tags FROM reading r
      JOIN reading_fts ON r.rowid = reading_fts.rowid
      WHERE reading_fts MATCH ? LIMIT 10
    `).all(ftsMatch) as Array<{ id: string; title: string; excerpt: string; tags: string }>
    results.reading = readRows.map(r => ({
      ...r, type: 'reading' as const,
      excerpt: r.excerpt || '',
      tags: JSON.parse(r.tags || '[]')
    }))
  } catch { /* */ }

  try {
    const watchRows = db.prepare(`
      SELECT w.id, w.title, w.creator as excerpt, w.tags FROM watching w
      JOIN watching_fts ON w.rowid = watching_fts.rowid
      WHERE watching_fts MATCH ? LIMIT 10
    `).all(ftsMatch) as Array<{ id: string; title: string; excerpt: string; tags: string }>
    results.watching = watchRows.map(r => ({
      ...r, type: 'watching' as const,
      excerpt: r.excerpt || '',
      tags: JSON.parse(r.tags || '[]')
    }))
  } catch { /* */ }

  results.total = results.notes.length + results.links.length + results.people.length +
    results.tasks.length + results.reading.length + results.watching.length

  return results
}
