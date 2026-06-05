import { NextRequest, NextResponse } from 'next/server'
import { getDb, logActivity, parseJsonFields } from '@/lib/db'
import type { InboxItem } from '@/types'

export async function GET() {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM inbox ORDER BY created_at DESC').all() as Record<string, unknown>[]
  const items = rows.map(r => ({
    ...r,
    processed: Boolean(r.processed),
  })) as InboxItem[]
  return NextResponse.json(items)
}

export async function POST(request: NextRequest) {
  const { content, type } = await request.json()
  if (!content) return NextResponse.json({ error: 'Content is required' }, { status: 400 })

  const db = getDb()
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(8))).toString('hex')
  const now = Math.floor(Date.now() / 1000)
  db.prepare('INSERT INTO inbox (id, content, type, created_at) VALUES (?, ?, ?, ?)').run(id, content, type || null, now)
  logActivity('created', 'inbox', id, content.slice(0, 50))

  const item = db.prepare('SELECT * FROM inbox WHERE id = ?').get(id) as Record<string, unknown>
  return NextResponse.json({ ...item, processed: Boolean(item.processed) }, { status: 201 })
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json()
  const db = getDb()
  db.prepare('DELETE FROM inbox WHERE id = ?').run(id)
  return NextResponse.json({ success: true })
}
