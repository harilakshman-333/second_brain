import { NextRequest, NextResponse } from 'next/server'
import { getAllNotes, createNote } from '@/lib/db/queries/notes'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q') || undefined
  const tags = searchParams.get('tags') || undefined
  const notes = getAllNotes(q, tags)
  return NextResponse.json(notes)
}

export async function POST(request: NextRequest) {
  const data = await request.json()
  if (!data.title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 })
  }
  const note = createNote(data)
  return NextResponse.json(note, { status: 201 })
}
