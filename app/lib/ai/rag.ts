import { getDb } from '@/lib/db'

export function buildContext(query: string): string {
  const db = getDb()
  const results: string[] = []

  const ftsQuery = query.replace(/[^\w\s]/g, '').trim()
  if (!ftsQuery) return 'No relevant context found.'

  const ftsMatch = `"${ftsQuery}"*`

  const tables = [
    { name: 'notes', fts: 'notes_fts', fields: 'n.title, n.body, n.tags' },
    { name: 'links', fts: 'links_fts', fields: 'n.title, n.url, n.description, n.tags' },
    { name: 'people', fts: 'people_fts', fields: 'n.name, n.company, n.role, n.notes' },
    { name: 'tasks', fts: 'tasks_fts', fields: 'n.title, n.description, n.status, n.priority' },
    { name: 'reading', fts: 'reading_fts', fields: 'n.title, n.author, n.status, n.notes' },
    { name: 'watching', fts: 'watching_fts', fields: 'n.title, n.creator, n.status, n.notes' },
  ]

  for (const table of tables) {
    try {
      const rows = db.prepare(`
        SELECT ${table.fields} FROM ${table.name} n
        JOIN ${table.fts} ON n.rowid = ${table.fts}.rowid
        WHERE ${table.fts} MATCH ?
        LIMIT 3
      `).all(ftsMatch) as Record<string, unknown>[]

      for (const row of rows) {
        results.push(`[${table.name.toUpperCase()}] ${JSON.stringify(row)}`)
      }
    } catch {
      // FTS may fail on empty tables or bad queries
    }
  }

  if (results.length === 0) {
    // Fallback: get recent items from each module
    try {
      const recentNotes = db.prepare('SELECT title, body FROM notes ORDER BY created_at DESC LIMIT 3').all() as Record<string, unknown>[]
      for (const r of recentNotes) results.push(`[NOTES] ${JSON.stringify(r)}`)

      const recentTasks = db.prepare('SELECT title, status, priority FROM tasks WHERE status != "done" ORDER BY priority ASC LIMIT 3').all() as Record<string, unknown>[]
      for (const r of recentTasks) results.push(`[TASKS] ${JSON.stringify(r)}`)
    } catch { /* */ }
  }

  return results.slice(0, 10).join('\n\n') || 'No relevant data found in the knowledge base.'
}
