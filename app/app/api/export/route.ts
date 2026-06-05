import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

export async function GET() {
  const db = getDb()
  const modules = ['notes', 'links', 'people', 'tasks', 'reading', 'watching']
  const data: Record<string, unknown[]> = {}

  for (const mod of modules) {
    data[mod] = db.prepare(`SELECT * FROM ${mod}`).all()
  }

  data.activity = db.prepare('SELECT * FROM activity').all()
  data.relations = db.prepare('SELECT * FROM relations').all()
  data.inbox = db.prepare('SELECT * FROM inbox').all()

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="second-brain-export-${new Date().toISOString().split('T')[0]}.json"`,
    },
  })
}
