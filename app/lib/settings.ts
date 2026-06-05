import fs from 'fs'
import path from 'path'
import os from 'os'
import type { AppSettings } from '@/types'

const SETTINGS_PATH = path.join(os.homedir(), 'second-brain', 'config', 'settings.json')

const DEFAULT_SETTINGS: AppSettings = {
  ollamaModel: 'llama3.1:8b',
  ollamaBaseUrl: 'http://localhost:11434',
  theme: 'dark',
  accentColour: '#6366f1',
  prompts: {
    autoTag: '',
    summariseUrl: '',
    categorise: '',
    dailyDigest: '',
    chatSystem: '',
    relatedItems: '',
    breakDownTask: '',
  },
  customFields: {
    notes: [],
    links: [],
    people: [],
    tasks: [],
    reading: [],
    watching: [],
  },
}

export function getSettings(): AppSettings {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      const raw = fs.readFileSync(SETTINGS_PATH, 'utf-8')
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
    }
  } catch { /* use defaults */ }
  return { ...DEFAULT_SETTINGS }
}

export function saveSettings(settings: Partial<AppSettings>): AppSettings {
  const current = getSettings()
  const merged = { ...current, ...settings }
  const dir = path.dirname(SETTINGS_PATH)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(merged, null, 2))
  return merged
}
