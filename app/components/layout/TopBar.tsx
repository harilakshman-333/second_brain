'use client'

import { useState } from 'react'
import { Search, Plus, MessageCircle } from 'lucide-react'
import SearchModal from '@/components/shared/SearchModal'
import QuickCapture from '@/components/layout/QuickCapture'
import ChatPanel from '@/components/ai/ChatPanel'

export default function TopBar() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [captureOpen, setCaptureOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)

  return (
    <>
      <header className="topbar">
        <div style={{ flex: 1, maxWidth: '480px' }}>
          <button
            className="input"
            onClick={() => setSearchOpen(true)}
            style={{
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--text-muted)',
              textAlign: 'left'
            }}
          >
            <Search size={14} />
            <span>Search everything… <kbd style={{
              fontSize: '10px',
              padding: '1px 5px',
              borderRadius: '3px',
              background: 'var(--bg-primary)',
              border: '1px solid var(--border)',
              marginLeft: '4px'
            }}>⌘⇧F</kbd></span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setCaptureOpen(true)}
            title="Quick Capture (Ctrl+K)"
          >
            <Plus size={14} />
            Capture
          </button>
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => setChatOpen(!chatOpen)}
            title="AI Chat (Ctrl+/)"
            style={chatOpen ? { background: 'var(--accent-muted)', color: 'var(--accent)' } : {}}
          >
            <MessageCircle size={18} />
          </button>
        </div>
      </header>

      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}
      {captureOpen && <QuickCapture onClose={() => setCaptureOpen(false)} />}
      {chatOpen && <ChatPanel onClose={() => setChatOpen(false)} />}
    </>
  )
}
