'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, X, Trash2, Loader2, AlertCircle } from 'lucide-react'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Task, TaskCreate, TaskStatus } from '@/types'

const COLUMNS: { status: TaskStatus; label: string; color: string }[] = [
  { status: 'inbox', label: 'Inbox', color: 'var(--text-muted)' },
  { status: 'next', label: 'Next', color: 'var(--info)' },
  { status: 'doing', label: 'Doing', color: 'var(--warning)' },
  { status: 'someday', label: 'Someday', color: 'var(--color-watching)' },
  { status: 'done', label: 'Done', color: 'var(--success)' },
]

const priorityColors = { 1: 'var(--danger)', 2: 'var(--warning)', 3: 'var(--text-muted)' }

function TaskCard({ task, onDelete, onEdit }: { task: Task; onDelete: () => void; onEdit: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const isOverdue = task.due_date && task.due_date < Date.now() / 1000 && task.status !== 'done'

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}
      className="kanban-card" onClick={onEdit}
    >
      <div style={{ position: 'relative', paddingLeft: '10px' }}>
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px',
          borderRadius: '2px', background: priorityColors[task.priority as 1 | 2 | 3] || priorityColors[2]
        }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <span style={{ fontSize: '13px', fontWeight: 500, lineHeight: 1.3 }}>{task.title}</span>
          <button className="btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); onDelete() }} style={{ opacity: 0.4, flexShrink: 0 }}>
            <Trash2 size={12} />
          </button>
        </div>
        {task.project && <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{task.project}</div>}
        <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {task.tags.slice(0, 2).map(t => <span key={t} className="tag">{t}</span>)}
          {isOverdue && (
            <span style={{ fontSize: '11px', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '2px' }}>
              <AlertCircle size={11} /> Overdue
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [showPanel, setShowPanel] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [form, setForm] = useState<TaskCreate>({ title: '' })
  const [saving, setSaving] = useState(false)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  const fetchTasks = useCallback(async () => {
    const res = await fetch('/api/tasks')
    setTasks(await res.json())
    setLoading(false)
  }, [])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over) return

    const taskId = active.id as string
    const overColumn = over.id as string

    if (COLUMNS.some(c => c.status === overColumn)) {
      await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: overColumn }),
      })
      fetchTasks()
    }
  }

  const openNew = (status?: TaskStatus) => {
    setEditingTask(null)
    setForm({ title: '', status: status || 'inbox', priority: 2 })
    setShowPanel(true)
  }

  const openEdit = (task: Task) => {
    setEditingTask(task)
    setForm({ title: task.title, description: task.description, status: task.status, priority: task.priority, project: task.project, tags: task.tags })
    setShowPanel(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) return
    setSaving(true)
    if (editingTask) {
      await fetch(`/api/tasks/${editingTask.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    } else {
      await fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    }
    setSaving(false); setShowPanel(false); fetchTasks()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this task?')) return
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' }); fetchTasks()
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>✓ Tasks</h1>
        <button className="btn btn-primary" onClick={() => openNew()}><Plus size={14} /> Add Task</button>
      </div>

      {loading ? (
        <div className="kanban-board">{COLUMNS.map(c => <div key={c.status} className="kanban-column"><div className="skeleton" style={{ height: '100px' }} /></div>)}</div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div className="kanban-board">
            {COLUMNS.map(col => {
              const colTasks = tasks.filter(t => t.status === col.status)
              return (
                <div key={col.status} className="kanban-column" id={col.status}>
                  <div className="kanban-column-header">
                    <span style={{ color: col.color }}>{col.label}</span>
                    <span className="count">{colTasks.length}</span>
                  </div>
                  <SortableContext items={colTasks.map(t => t.id)} strategy={verticalListSortingStrategy} id={col.status}>
                    {colTasks.map(task => (
                      <TaskCard key={task.id} task={task} onDelete={() => handleDelete(task.id)} onEdit={() => openEdit(task)} />
                    ))}
                  </SortableContext>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ width: '100%', justifyContent: 'center', color: 'var(--text-muted)', marginTop: '4px' }}
                    onClick={() => openNew(col.status)}
                  >
                    <Plus size={13} /> Add
                  </button>
                </div>
              )
            })}
          </div>
        </DndContext>
      )}

      {showPanel && (
        <>
          <div className="panel-overlay" onClick={() => setShowPanel(false)} />
          <div className="panel slide-in">
            <div className="panel-header">
              <span style={{ fontWeight: 600 }}>{editingTask ? 'Edit Task' : 'New Task'}</span>
              <button className="btn-ghost btn-icon" onClick={() => setShowPanel(false)}><X size={16} /></button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Title *</label>
                <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Description</label>
                <textarea className="input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Status</label>
                  <select className="input" value={form.status || 'inbox'} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                    {COLUMNS.map(c => <option key={c.status} value={c.status}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Priority</label>
                  <select className="input" value={form.priority || 2} onChange={(e) => setForm({ ...form, priority: parseInt(e.target.value) as 1 | 2 | 3 })}>
                    <option value={1}>🔴 High</option>
                    <option value={2}>🟡 Medium</option>
                    <option value={3}>⚪ Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>Project</label>
                <input className="input" value={form.project || ''} onChange={(e) => setForm({ ...form, project: e.target.value })} />
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                <button className="btn btn-secondary" onClick={() => setShowPanel(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.title.trim()}>
                  {saving ? <Loader2 size={14} className="pulse" /> : null} Save
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
