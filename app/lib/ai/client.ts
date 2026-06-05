import type { ChatMessage } from '@/types'

const DEFAULT_BASE = 'http://localhost:11434'

function getBaseUrl(): string {
  return process.env.OLLAMA_BASE_URL || DEFAULT_BASE
}

export async function ollamaGenerate(prompt: string, model: string): Promise<string> {
  const res = await fetch(`${getBaseUrl()}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false }),
    signal: AbortSignal.timeout(30000),
  })
  if (!res.ok) throw new Error(`Ollama error: ${res.status}`)
  const data = await res.json()
  return data.response as string
}

export async function ollamaChat(messages: ChatMessage[], model: string): Promise<Response> {
  return fetch(`${getBaseUrl()}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: true }),
  })
}

export async function checkOllama(): Promise<boolean> {
  try {
    const res = await fetch(`${getBaseUrl()}/api/tags`, {
      signal: AbortSignal.timeout(2000),
    })
    return res.ok
  } catch {
    return false
  }
}

export async function listModels(): Promise<string[]> {
  try {
    const res = await fetch(`${getBaseUrl()}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return (data.models || []).map((m: { name: string }) => m.name)
  } catch {
    return []
  }
}
