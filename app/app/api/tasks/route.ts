import { NextRequest, NextResponse } from 'next/server'
import { getAllTasks, createTask } from '@/lib/db/queries/tasks'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') || undefined
  const q = searchParams.get('q') || undefined
  const tasks = getAllTasks(status, q)
  return NextResponse.json(tasks)
}

export async function POST(request: NextRequest) {
  const data = await request.json()
  if (!data.title) return NextResponse.json({ error: 'Title is required' }, { status: 400 })
  const task = createTask(data)
  return NextResponse.json(task, { status: 201 })
}
