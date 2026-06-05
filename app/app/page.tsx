'use client'

import { useEffect, useState } from 'react'
import { TrendingUp, RefreshCw, Loader2, FileText, LinkIcon, Users, CheckSquare, BookOpen, PlayCircle, Sparkles } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import type { DashboardData } from '@/types'
import { formatRelativeTime, MODULE_COLORS } from '@/lib/utils'

const moduleIcons: Record<string, React.ElementType> = {
  notes: FileText, links: LinkIcon, people: Users,
  tasks: CheckSquare, reading: BookOpen, watching: PlayCircle,
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [digest, setDigest] = useState<string | null>(null)
  const [digestLoading, setDigestLoading] = useState(false)

  useEffect(() => {
    fetch('/api/dashboard').then(r => r.json()).then(setData).catch(() => {})
  }, [])

  const loadDigest = async () => {
    if (!data) return
    setDigestLoading(true)
    try {
      const activityText = data.recent_activity
        .map(a => `${a.action} ${a.item_type}: "${a.item_title}"`)
        .join('\n')
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: 'dailyDigest', content: activityText || 'No recent activity' }),
      })
      const json = await res.json()
      setDigest(json.result || 'AI is unavailable. Start Ollama to get your daily digest.')
    } catch {
      setDigest('Could not generate digest. Is Ollama running?')
    }
    setDigestLoading(false)
  }

  if (!data) {
    return (
      <div className="fade-in">
        <div className="stats-grid" style={{ marginBottom: '24px' }}>
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: '88px', borderRadius: '12px' }} />)}
        </div>
        <div className="skeleton" style={{ height: '300px', borderRadius: '12px' }} />
      </div>
    )
  }

  const hours = new Date().getHours()
  const greeting = hours < 12 ? 'Good morning' : hours < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700 }}>
          {greeting} ✦
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
          <div style={{
            width: '8px', height: '8px', borderRadius: '50%',
            background: data.ollama_online ? 'var(--success)' : 'var(--danger)',
          }} className={data.ollama_online ? 'pulse' : ''} />
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Ollama {data.ollama_online ? 'online' : 'offline'}
          </span>
        </div>
      </div>

      {/* Daily Digest */}
      <div className="digest-card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} color="var(--accent)" />
            <span style={{ fontWeight: 600, fontSize: '14px' }}>Daily Digest</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={loadDigest} disabled={digestLoading}>
            {digestLoading ? <Loader2 size={14} className="pulse" /> : <RefreshCw size={14} />}
            {digest ? 'Refresh' : 'Generate'}
          </button>
        </div>
        {digest ? (
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {digest}
          </div>
        ) : (
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Click Generate to get an AI summary of your recent activity.
          </p>
        )}
      </div>

      {/* Stats Cards */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        {data.counts.map(c => {
          const Icon = moduleIcons[c.module] || FileText
          const color = MODULE_COLORS[c.module] || 'var(--accent)'
          return (
            <div key={c.module} className="stat-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Icon size={18} style={{ color }} />
                <span className={`stat-delta ${c.added_this_week > 0 ? 'positive' : 'zero'}`}>
                  {c.added_this_week > 0 ? `+${c.added_this_week}` : '—'} this week
                </span>
              </div>
              <div className="stat-value" style={{ color }}>{c.total}</div>
              <div className="stat-label" style={{ textTransform: 'capitalize' }}>{c.module}</div>
            </div>
          )
        })}
      </div>

      {/* Chart + Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '16px' }}>
        {/* Activity Chart */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          padding: '20px',
        }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={16} />
            Activity (30 days)
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.chart_data}>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} width={30} />
              <Tooltip
                contentStyle={{
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Area type="monotone" dataKey="notes" stackId="1" fill={MODULE_COLORS.notes} stroke={MODULE_COLORS.notes} fillOpacity={0.6} />
              <Area type="monotone" dataKey="links" stackId="1" fill={MODULE_COLORS.links} stroke={MODULE_COLORS.links} fillOpacity={0.6} />
              <Area type="monotone" dataKey="tasks" stackId="1" fill={MODULE_COLORS.tasks} stroke={MODULE_COLORS.tasks} fillOpacity={0.6} />
              <Area type="monotone" dataKey="people" stackId="1" fill={MODULE_COLORS.people} stroke={MODULE_COLORS.people} fillOpacity={0.6} />
              <Area type="monotone" dataKey="reading" stackId="1" fill={MODULE_COLORS.reading} stroke={MODULE_COLORS.reading} fillOpacity={0.6} />
              <Area type="monotone" dataKey="watching" stackId="1" fill={MODULE_COLORS.watching} stroke={MODULE_COLORS.watching} fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Activity Feed */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          padding: '16px',
        }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Recent Activity</h3>
          {data.recent_activity.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
              No activity yet. Start adding items!
            </p>
          ) : (
            data.recent_activity.map(a => (
              <div key={a.id} className="activity-item">
                <div className="activity-dot" style={{ background: MODULE_COLORS[a.item_type] || 'var(--text-muted)' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ textTransform: 'capitalize', color: 'var(--text-muted)', fontSize: '11px' }}>{a.action}</span>
                  {' '}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {a.item_title?.slice(0, 40)}
                  </span>
                </div>
                <span className="activity-time">{formatRelativeTime(a.created_at)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
