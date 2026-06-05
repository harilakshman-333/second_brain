import { NextRequest, NextResponse } from 'next/server'
import { getAllLinks, createLink } from '@/lib/db/queries/links'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q') || undefined
  const status = searchParams.get('status') || undefined
  const tags = searchParams.get('tags') || undefined
  const links = getAllLinks(q, status, tags)
  return NextResponse.json(links)
}

export async function POST(request: NextRequest) {
  const data = await request.json()
  if (!data.url) return NextResponse.json({ error: 'URL is required' }, { status: 400 })
  const link = createLink(data)
  return NextResponse.json(link, { status: 201 })
}
