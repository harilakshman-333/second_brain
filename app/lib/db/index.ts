import Database from 'better-sqlite3'
import path from 'path'
import os from 'os'
import fs from 'fs'
import { initSchema } from './schema'

const DB_PATH = path.join(os.homedir(), 'second-brain', 'data', 'brain.db')

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!db) {
    // Ensure directory exists
    const dir = path.dirname(DB_PATH)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    
    db = new Database(DB_PATH)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    initSchema(db)
  }
  return db
}

export function logActivity(
  action: string,
  itemType: string,
  itemId: string,
  itemTitle: string
) {
  const database = getDb()
  database.prepare(`
    INSERT INTO activity (action, item_type, item_id, item_title)
    VALUES (?, ?, ?, ?)
  `).run(action, itemType, itemId, itemTitle)
}

// Helper: parse JSON fields from DB rows
export function parseJsonFields<T>(row: Record<string, unknown>, fields: string[]): T {
  const parsed = { ...row }
  for (const field of fields) {
    if (typeof parsed[field] === 'string') {
      try {
        parsed[field] = JSON.parse(parsed[field] as string)
      } catch {
        parsed[field] = []
      }
    }
  }
  return parsed as T
}
