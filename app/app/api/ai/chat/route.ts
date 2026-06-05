import { NextRequest } from 'next/server'
import { ollamaChat } from '@/lib/ai/client'
import { PROMPTS } from '@/lib/ai/prompts'
import { buildContext } from '@/lib/ai/rag'
import { getSettings } from '@/lib/settings'
import type { ChatMessage } from '@/types'

export async function POST(request: NextRequest) {
  const { messages, model } = await request.json() as { messages: ChatMessage[]; model?: string }
  const settings = getSettings()
  const selectedModel = model || settings.ollamaModel

  // Build context from the user's latest message
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')
  const context = lastUserMsg ? buildContext(lastUserMsg.content) : ''

  // Prepend system message with context
  const systemMsg: ChatMessage = {
    role: 'system',
    content: PROMPTS.chatSystem(context),
  }

  const fullMessages = [systemMsg, ...messages.filter(m => m.role !== 'system')]

  try {
    const response = await ollamaChat(fullMessages, selectedModel)

    if (!response.ok || !response.body) {
      return new Response(JSON.stringify({ error: 'AI unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Stream the response as SSE
    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            const chunk = decoder.decode(value, { stream: true })
            const lines = chunk.split('\n').filter(l => l.trim())

            for (const line of lines) {
              try {
                const data = JSON.parse(line)
                if (data.message?.content) {
                  controller.enqueue(
                    new TextEncoder().encode(`data: ${JSON.stringify({ content: data.message.content })}\n\n`)
                  )
                }
                if (data.done) {
                  controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'))
                }
              } catch {
                // skip malformed lines
              }
            }
          }
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (err) {
    console.error('[AI Chat] Error:', err)
    return new Response(JSON.stringify({ error: 'AI unavailable' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
