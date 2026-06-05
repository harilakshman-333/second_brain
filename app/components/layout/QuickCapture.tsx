'use client'

import { useState, useRef, useEffect } from 'react'
import { X, Loader2, Sparkles } from 'lucide-react'
import { isUrl } from '@/lib/utils'

interface QuickCaptureProps {
  onClose: () => void
}

export default function QuickCapture({ onClose }: QuickCaptureProps) {
  const [content, setContent] = useState('')
  const [detectedType, setDetectedType] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [saved, setSaved] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    if (isUrl(content.trim())) {
      setDetectedType('link')
    } else if (content.trim().length > 0) {
      setDetectedType('note')
    } else {
      setDetectedType(null)
    }
  }, [content])

  const handleSave = async (targetType?: string) => {
    if (!content.trim()) return
    setProcessing(true)

    try {
      if (targetType === 'link' && isUrl(content.trim())) {
        // Fetch URL metadata and save as link
        const metaRes = await fetch('/api/links', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: content.trim() }),
        })
        if (metaRes.ok) {
          // Try to auto-summarize in background
          fetch('/api/ai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ task: 'autoTag', content: content.trim() }),
          }).catch(() => {})
        }
      } else if (targetType === 'note') {
        await fetch('/api/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: content.trim().slice(0, 100), body: content.trim() }),
        })
      } else {
        // Save to inbox for AI categorization
        await fetch('/api/inbox', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: content.trim() }),
        })
      }

      setSaved(true)
      setTimeout(onClose, 600)
    } catch {
      setProcessing(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={18} color="var(--accent)" />
            <span style={{ fontWeight: 600, fontSize: '15px' }}>Quick Capture</span>
          </div>
          <button className="btn-ghost btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <textarea
          ref={inputRef}
          className="input"
          placeholder="Paste a URL or type an idea…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSave()
          }}
          style={{ minHeight: '100px', resize: 'none' }}
        />

        {detectedType && (
          <div style={{
            marginTop: '12px',
            fontSize: '12px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <span>{detectedType === 'link' ? '🔗' : '📝'}</span>
            <span>Detected: <strong style={{ color: 'var(--text-primary)' }}>{detectedType === 'link' ? 'Link' : 'Note'}</strong></span>
          </div>
        )}

        {saved ? (
          <div style={{ marginTop: '16px', textAlign: 'center', color: 'var(--success)', fontWeight: 600 }}>
            ✓ Saved!
          </div>
        ) : (
          <div style={{ marginTop: '16px', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => handleSave()} disabled={processing || !content.trim()}>
              {processing ? <Loader2 size={14} className="pulse" /> : null}
              Save to Inbox
            </button>
            {detectedType && (
              <button className="btn btn-primary btn-sm" onClick={() => handleSave(detectedType)} disabled={processing}>
                {processing ? <Loader2 size={14} className="pulse" /> : null}
                Save as {detectedType === 'link' ? 'Link' : 'Note'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
