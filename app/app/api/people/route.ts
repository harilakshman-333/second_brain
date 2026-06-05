import { NextRequest, NextResponse } from 'next/server'
import { getAllPeople, createPerson } from '@/lib/db/queries/people'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q') || undefined
  const people = getAllPeople(q)
  return NextResponse.json(people)
}

export async function POST(request: NextRequest) {
  const data = await request.json()
  if (!data.name) return NextResponse.json({ error: 'Name is required' }, { status: 400 })
  const person = createPerson(data)
  return NextResponse.json(person, { status: 201 })
}
