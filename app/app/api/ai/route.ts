import { NextRequest, NextResponse } from 'next/server'
import { ollamaGenerate } from '@/lib/ai/client'
import { PROMPTS } from '@/lib/ai/prompts'
import { getSettings } from '@/lib/settings'

export async function POST(request: NextRequest) {
  const { task, content, model, extra } = await request.json()
  const settings = getSettings()
  const selectedModel = model || settings.ollamaModel

  try {
    let prompt: string

    switch (task) {
      case 'autoTag':
        prompt = PROMPTS.autoTag(content, (extra?.existingTags as string[]) || [])
        break
      case 'summariseUrl':
        prompt = PROMPTS.summariseUrl(
          (extra?.title as string) || '',
          (extra?.description as string) || '',
          content
        )
        break
      case 'categorise':
        prompt = PROMPTS.categorise(content)
        break
      case 'dailyDigest':
        prompt = PROMPTS.dailyDigest(content)
        break
      case 'relatedItems':
        prompt = PROMPTS.relatedItems(content, (extra?.candidates as string) || '')
        break
      case 'breakDownTask':
        prompt = PROMPTS.breakDownTask(content, (extra?.description as string) || '')
        break
      default:
        return NextResponse.json({ error: 'Unknown task' }, { status: 400 })
    }

    const result = await ollamaGenerate(prompt, selectedModel)

    // Try to parse JSON if the task expects it
    if (['autoTag', 'relatedItems', 'breakDownTask'].includes(task)) {
      try {
        const jsonMatch = result.match(/\[[\s\S]*?\]/)
        if (jsonMatch) {
          return NextResponse.json({ result: JSON.parse(jsonMatch[0]) })
        }
      } catch { /* return raw */ }
    }

    return NextResponse.json({ result: result.trim() })
  } catch (err) {
    console.error('[AI] Ollama error:', err)
    return NextResponse.json({ result: null, error: 'AI unavailable' }, { status: 503 })
  }
}
