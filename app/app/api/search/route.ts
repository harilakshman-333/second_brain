import { NextRequest, NextResponse } from 'next/server'
import { globalSearch } from '@/lib/db/queries/search'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q') || ''
  if (!q.trim()) return NextResponse.json({ notes: [], links: [], people: [], tasks: [], reading: [], watching: [], total: 0 })
  const results = globalSearch(q)
  return NextResponse.json(results)
}
