'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, Loader2 } from 'lucide-react'
import type { ChatMessage } from '@/types'

export default function ChatPage() {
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
        setMessages([...newMessages, { role: 'assistant', content: '⚠️ AI is unavailable. Make sure Ollama is running on localhost:11434.' }])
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
      setMessages([...newMessages, { role: 'assistant', content: '⚠️ Connection error.' }])
    }
    setStreaming(false)
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={22} color="var(--accent)" /> Chat AI
        </h1>
        {messages.length > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={() => setMessages([])}>Clear chat</button>
        )}
      </div>

      <div style={{
        flex: 1, overflowY: 'auto', padding: '16px 0', display: 'flex', flexDirection: 'column', gap: '12px',
      }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
            <Sparkles size={40} style={{ opacity: 0.2, margin: '0 auto 16px' }} />
            <h3 style={{ fontWeight: 600, fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Ask your second brain</h3>
            <p style={{ fontSize: '13px', maxWidth: '400px', margin: '0 auto' }}>
              I can search through your notes, links, tasks, and everything else. Try asking:
            </p>
            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
              {['"What notes do I have about design?"', '"Who do I know at Google?"', '"What tasks are overdue?"'].map(q => (
                <button key={q} className="btn btn-ghost btn-sm" onClick={() => { setInput(q.replace(/"/g, '')); inputRef.current?.focus() }}
                  style={{ fontSize: '12px', color: 'var(--accent)' }}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} style={{
            maxWidth: '80%', alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
            padding: '12px 16px', borderRadius: '14px', fontSize: '13px', lineHeight: 1.6,
            background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg-secondary)',
            color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
            border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
            borderBottomRightRadius: msg.role === 'user' ? '4px' : '14px',
            borderBottomLeftRadius: msg.role === 'assistant' ? '4px' : '14px',
            whiteSpace: 'pre-wrap',
          }}>
            {msg.content || (streaming && i === messages.length - 1 ? <Loader2 size={14} className="pulse" /> : null)}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div style={{
        padding: '12px 0', borderTop: '1px solid var(--border)', display: 'flex', gap: '8px',
      }}>
        <input
          ref={inputRef}
          className="input"
          placeholder="Ask anything about your brain…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          disabled={streaming}
          style={{ fontSize: '14px' }}
        />
        <button className="btn btn-primary" onClick={sendMessage} disabled={streaming || !input.trim()}>
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}
