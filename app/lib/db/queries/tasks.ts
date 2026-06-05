import { getDb, logActivity, parseJsonFields } from '../index'
import type { Task, TaskCreate, TaskUpdate } from '@/types'

export function getAllTasks(status?: string, q?: string): Task[] {
  const db = getDb()
  let rows
  if (q) {
    rows = db.prepare(`
      SELECT t.* FROM tasks t
      JOIN tasks_fts fts ON t.rowid = fts.rowid
      WHERE tasks_fts MATCH ?
      ORDER BY t.priority ASC, t.created_at DESC
    `).all(q)
  } else if (status) {
    rows = db.prepare('SELECT * FROM tasks WHERE status = ? ORDER BY priority ASC, created_at DESC').all(status)
  } else {
    rows = db.prepare('SELECT * FROM tasks ORDER BY priority ASC, created_at DESC').all()
  }
  return (rows as Record<string, unknown>[]).map(r => parseJsonFields<Task>(r, ['tags', 'linked_items']))
}

export function getTaskById(id: string): Task | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Record<string, unknown> | undefined
  if (!row) return null
  return parseJsonFields<Task>(row, ['tags', 'linked_items'])
}

export function createTask(data: TaskCreate): Task {
  const db = getDb()
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(8))).toString('hex')
  const now = Math.floor(Date.now() / 1000)
  db.prepare(`
    INSERT INTO tasks (id, title, description, status, priority, project, due_date, tags, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.title, data.description || '', data.status || 'inbox', data.priority || 2, data.project || null, data.due_date || null, JSON.stringify(data.tags || []), now, now)
  logActivity('created', 'tasks', id, data.title)
  return getTaskById(id)!
}

export function updateTask(id: string, data: TaskUpdate): Task | null {
  const db = getDb()
  const existing = getTaskById(id)
  if (!existing) return null
  const now = Math.floor(Date.now() / 1000)
  const updates: string[] = []
  const values: unknown[] = []

  if (data.title !== undefined) { updates.push('title = ?'); values.push(data.title) }
  if (data.description !== undefined) { updates.push('description = ?'); values.push(data.description) }
  if (data.status !== undefined) {
    updates.push('status = ?'); values.push(data.status)
    if (data.status === 'done' && existing.status !== 'done') {
      updates.push('completed_at = ?'); values.push(now)
      logActivity('completed', 'tasks', id, data.title || existing.title)
    }
  }
  if (data.priority !== undefined) { updates.push('priority = ?'); values.push(data.priority) }
  if (data.project !== undefined) { updates.push('project = ?'); values.push(data.project) }
  if (data.due_date !== undefined) { updates.push('due_date = ?'); values.push(data.due_date) }
  if (data.tags !== undefined) { updates.push('tags = ?'); values.push(JSON.stringify(data.tags)) }
  if (data.linked_items !== undefined) { updates.push('linked_items = ?'); values.push(JSON.stringify(data.linked_items)) }
  updates.push('updated_at = ?'); values.push(now)
  values.push(id)

  db.prepare(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`).run(...values)
  if (data.status !== 'done') logActivity('updated', 'tasks', id, data.title || existing.title)
  return getTaskById(id)
}

export function deleteTask(id: string): boolean {
  const db = getDb()
  const existing = getTaskById(id)
  if (!existing) return false
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id)
  logActivity('deleted', 'tasks', id, existing.title)
  return true
}
