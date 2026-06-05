import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import type { GraphData, GraphNode, GraphEdge } from '@/types'

export async function GET() {
  const db = getDb()
  const nodes: GraphNode[] = []
  const edges: GraphEdge[] = []

  const modules = [
    { table: 'notes', titleField: 'title' },
    { table: 'links', titleField: 'title' },
    { table: 'people', titleField: 'name' },
    { table: 'tasks', titleField: 'title' },
    { table: 'reading', titleField: 'title' },
    { table: 'watching', titleField: 'title' },
  ]

  for (const mod of modules) {
    const rows = db.prepare(
      `SELECT id, ${mod.titleField} as title, tags FROM ${mod.table}`
    ).all() as Array<{ id: string; title: string; tags: string }>

    for (const row of rows) {
      nodes.push({
        id: row.id,
        type: mod.table as GraphNode['type'],
        title: row.title || 'Untitled',
        tags: JSON.parse(row.tags || '[]'),
      })
    }
  }

  // Get relations
  const relations = db.prepare('SELECT * FROM relations').all() as Array<{
    from_id: string; to_id: string; strength: number; source: string
  }>

  for (const rel of relations) {
    edges.push({
      source: rel.from_id,
      target: rel.to_id,
      strength: rel.strength,
      source_type: rel.source as 'manual' | 'ai',
    })
  }

  // Auto-generate edges from shared tags
  const tagMap = new Map<string, string[]>()
  for (const node of nodes) {
    for (const tag of node.tags) {
      if (!tagMap.has(tag)) tagMap.set(tag, [])
      tagMap.get(tag)!.push(node.id)
    }
  }

  for (const [, nodeIds] of tagMap) {
    if (nodeIds.length > 1 && nodeIds.length <= 10) {
      for (let i = 0; i < nodeIds.length; i++) {
        for (let j = i + 1; j < nodeIds.length; j++) {
          const exists = edges.some(
            e => (e.source === nodeIds[i] && e.target === nodeIds[j]) ||
                 (e.source === nodeIds[j] && e.target === nodeIds[i])
          )
          if (!exists) {
            edges.push({
              source: nodeIds[i],
              target: nodeIds[j],
              strength: 0.5,
              source_type: 'ai',
            })
          }
        }
      }
    }
  }

  const data: GraphData = { nodes, edges }
  return NextResponse.json(data)
}
