import { NextRequest, NextResponse } from 'next/server'
import { getAllReading, createReading } from '@/lib/db/queries/reading'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') || undefined
  const q = searchParams.get('q') || undefined
  return NextResponse.json(getAllReading(status, q))
}

export async function POST(request: NextRequest) {
  const data = await request.json()
  if (!data.title) return NextResponse.json({ error: 'Title is required' }, { status: 400 })
  return NextResponse.json(createReading(data), { status: 201 })
}
