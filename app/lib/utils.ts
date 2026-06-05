import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatRelativeTime(unixTimestamp: number): string {
  const now = Math.floor(Date.now() / 1000)
  const diff = now - unixTimestamp

  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  if (diff < 2592000) return `${Math.floor(diff / 604800)}w ago`
  return new Date(unixTimestamp * 1000).toLocaleDateString()
}

export function formatDate(unixTimestamp: number): string {
  return new Date(unixTimestamp * 1000).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export const MODULE_COLORS: Record<string, string> = {
  notes: '#6366f1',
  links: '#0ea5e9',
  people: '#f59e0b',
  tasks: '#ef4444',
  reading: '#22c55e',
  watching: '#a855f7',
}

export const MODULE_LABELS: Record<string, string> = {
  notes: 'Notes',
  links: 'Links',
  people: 'People',
  tasks: 'Tasks',
  reading: 'Reading',
  watching: 'Watching',
}

export function isUrl(text: string): boolean {
  try {
    new URL(text)
    return true
  } catch {
    return false
  }
}
