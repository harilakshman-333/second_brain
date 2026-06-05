import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { checkOllama } from '@/lib/ai/client'
import type { DashboardData, ChartDataPoint, ActivityItem } from '@/types'

export async function GET() {
  const db = getDb()
  const now = Math.floor(Date.now() / 1000)
  const oneWeekAgo = now - 7 * 86400
  const thirtyDaysAgo = now - 30 * 86400

  // Module counts
  const modules = ['notes', 'links', 'people', 'tasks', 'reading', 'watching'] as const
  const dateField: Record<string, string> = {
    notes: 'created_at', links: 'created_at', people: 'created_at',
    tasks: 'created_at', reading: 'added_at', watching: 'added_at',
  }

  const counts = modules.map(mod => {
    const total = (db.prepare(`SELECT COUNT(*) as c FROM ${mod}`).get() as { c: number }).c
    const added_this_week = (db.prepare(
      `SELECT COUNT(*) as c FROM ${mod} WHERE ${dateField[mod]} >= ?`
    ).get(oneWeekAgo) as { c: number }).c
    return { module: mod, total, added_this_week }
  })

  // Recent activity
  const recent_activity = db.prepare(
    'SELECT * FROM activity ORDER BY created_at DESC LIMIT 10'
  ).all() as ActivityItem[]

  // Chart data: daily counts per module for last 30 days
  const chart_data: ChartDataPoint[] = []
  for (let i = 29; i >= 0; i--) {
    const dayStart = now - (i + 1) * 86400
    const dayEnd = now - i * 86400
    const date = new Date(dayEnd * 1000).toISOString().split('T')[0]

    const point: ChartDataPoint = {
      date,
      notes: 0, links: 0, people: 0, tasks: 0, reading: 0, watching: 0,
    }

    for (const mod of modules) {
      const count = (db.prepare(
        `SELECT COUNT(*) as c FROM activity WHERE item_type = ? AND created_at >= ? AND created_at < ? AND action = 'created'`
      ).get(mod, dayStart, dayEnd) as { c: number }).c
      point[mod as keyof Omit<ChartDataPoint, 'date'>] = count
    }

    chart_data.push(point)
  }

  const ollama_online = await checkOllama()

  const data: DashboardData = { counts, recent_activity, chart_data, ollama_online }
  return NextResponse.json(data)
}
