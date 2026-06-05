'use client'

import { useEffect, useState } from 'react'
import { Settings as SettingsIcon, Check, AlertCircle, Download, Upload, Trash2, Loader2, Cpu } from 'lucide-react'
import type { AppSettings } from '@/types'

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [models, setModels] = useState<string[]>([])
  const [ollamaOnline, setOllamaOnline] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(setSettings).catch(() => {})
    fetch('/api/ollama/models').then(r => r.json()).then(d => {
      setModels(d.models || [])
      setOllamaOnline((d.models || []).length > 0 || false)
    }).catch(() => setOllamaOnline(false))
    fetch('/api/dashboard').then(r => r.json()).then(d => setOllamaOnline(d.ollama_online)).catch(() => {})
  }, [])

  const handleSave = async () => {
    if (!settings) return
    setSaving(true)
    await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) })
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleExport = async () => {
    const res = await fetch('/api/export')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `second-brain-export-${new Date().toISOString().split('T')[0]}.json`
    a.click(); URL.revokeObjectURL(url)
  }

  if (!settings) {
    return <div className="fade-in"><div className="skeleton" style={{ height: '400px', borderRadius: '12px' }} /></div>
  }

  return (
    <div className="fade-in" style={{ maxWidth: '720px' }}>
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>⚙️ Settings</h1>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 size={14} className="pulse" /> : saved ? <Check size={14} /> : null}
          {saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>

      {/* AI Model */}
      <div className="settings-section">
        <h3><Cpu size={16} /> AI Model</h3>
        <div className="settings-row">
          <label>Ollama Status</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: ollamaOnline ? 'var(--success)' : 'var(--danger)',
            }} className={ollamaOnline ? 'pulse' : ''} />
            <span style={{ fontSize: '13px', color: ollamaOnline ? 'var(--success)' : 'var(--danger)' }}>
              {ollamaOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
        <div className="settings-row">
          <label>Model</label>
          <select className="input" style={{ width: '240px' }}
            value={settings.ollamaModel}
            onChange={(e) => setSettings({ ...settings, ollamaModel: e.target.value })}
          >
            {models.length > 0 ? (
              models.map(m => <option key={m} value={m}>{m}</option>)
            ) : (
              <option value={settings.ollamaModel}>{settings.ollamaModel}</option>
            )}
          </select>
        </div>
        <div className="settings-row">
          <label>Base URL</label>
          <input className="input" style={{ width: '240px' }}
            value={settings.ollamaBaseUrl}
            onChange={(e) => setSettings({ ...settings, ollamaBaseUrl: e.target.value })}
          />
        </div>
        {!ollamaOnline && (
          <div style={{ marginTop: '10px', padding: '10px', background: 'rgba(239,68,68,0.1)', borderRadius: '8px', fontSize: '12px', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={14} />
            Ollama is not running. Start it with: <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '4px' }}>ollama serve</code>
          </div>
        )}
      </div>

      {/* Appearance */}
      <div className="settings-section">
        <h3>🎨 Appearance</h3>
        <div className="settings-row">
          <label>Theme</label>
          <div className="tab-pills">
            {(['dark', 'light', 'system'] as const).map(t => (
              <button key={t} className={`tab-pill ${settings.theme === t ? 'active' : ''}`}
                onClick={() => setSettings({ ...settings, theme: t })}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="settings-row">
          <label>Accent Colour</label>
          <div style={{ display: 'flex', gap: '6px' }}>
            {['#6366f1', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#a855f7'].map(c => (
              <button key={c} onClick={() => setSettings({ ...settings, accentColour: c })}
                style={{
                  width: '28px', height: '28px', borderRadius: '50%', border: settings.accentColour === c ? '2px solid white' : '2px solid transparent',
                  background: c, cursor: 'pointer', transition: 'transform 0.1s',
                }}
                onMouseEnter={(e) => (e.target as HTMLElement).style.transform = 'scale(1.15)'}
                onMouseLeave={(e) => (e.target as HTMLElement).style.transform = 'scale(1)'}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Data */}
      <div className="settings-section">
        <h3>💾 Data</h3>
        <div className="settings-row">
          <label>Export all data as JSON</label>
          <button className="btn btn-secondary btn-sm" onClick={handleExport}>
            <Download size={14} /> Export
          </button>
        </div>
        <div className="settings-row">
          <label>Data location</label>
          <code style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>~/second-brain/data/brain.db</code>
        </div>
      </div>

      {/* About */}
      <div className="settings-section">
        <h3>ℹ️ About</h3>
        <div className="settings-row">
          <label>Version</label>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>1.0.0</span>
        </div>
        <div className="settings-row">
          <label>Stack</label>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Next.js · SQLite · Ollama</span>
        </div>
      </div>
    </div>
  )
}
