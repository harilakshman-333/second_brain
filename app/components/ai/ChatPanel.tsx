'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, X, Sparkles, Loader2 } from 'lucide-react'
import type { ChatMessage } from '@/types'

export default function ChatPanel({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { inputRef.current?.focus() }, [])
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || streaming) return
    const userMsg: ChatMessage = { role: 'user', content: input.trim() }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setStreaming(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      })

      if (!res.ok || !res.body) {
        setMessages([...newMessages, { role: 'assistant', content: '⚠️ AI is unavailable. Make sure Ollama is running.' }])
        setStreaming(false)
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let assistantContent = ''

      setMessages([...newMessages, { role: 'assistant', content: '' }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n').filter(l => l.startsWith('data: '))

        for (const line of lines) {
          const data = line.replace('data: ', '')
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data)
            if (parsed.content) {
              assistantContent += parsed.content
              setMessages(prev => {
                const updated = [...prev]
                updated[updated.length - 1] = { role: 'assistant', content: assistantContent }
                return updated
              })
            }
          } catch { /* skip */ }
        }
      }
    } catch {
      setMessages([...newMessages, { role: 'assistant', content: '⚠️ Connection error. Is Ollama running?' }])
    }

    setStreaming(false)
  }

  return (
    <div className="panel chat-panel slide-in">
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={16} color="var(--accent)" />
          <span style={{ fontWeight: 600, fontSize: '14px' }}>Ask your brain</span>
        </div>
        <button className="btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
      </div>

      <div className="chat-messages" style={{ flex: 1 }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
            <Sparkles size={32} style={{ opacity: 0.3, margin: '0 auto 12px' }} />
            <p style={{ fontSize: '13px' }}>Ask me anything about your second brain.</p>
            <p style={{ fontSize: '11px', marginTop: '8px' }}>
              &ldquo;What notes did I save about design?&rdquo;<br />
              &ldquo;Who do I know at Google?&rdquo;
            </p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`chat-msg ${msg.role}`}>
            {msg.content || (streaming && i === messages.length - 1 ? (
              <Loader2 size={14} className="pulse" />
            ) : null)}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <input
          ref={inputRef}
          className="input"
          placeholder="Type a question…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          disabled={streaming}
        />
        <button className="btn btn-primary btn-icon" onClick={sendMessage} disabled={streaming || !input.trim()}>
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}
