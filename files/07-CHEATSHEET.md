# Quick Reference Cheat Sheet
## Second Brain — Everything on one page

---

## Stack at a glance
| What | Tool | Why |
|------|------|-----|
| Framework | Next.js 14 (App Router) | React + API routes in one |
| UI | Tailwind CSS + shadcn/ui | Fast, beautiful, dark mode |
| Database | SQLite via better-sqlite3 | Zero config, local, fast |
| AI | Ollama (local) | Free, private, no API key |
| Charts | Recharts | React-native charts |
| Drag & drop | @dnd-kit | Kanban tasks |
| Markdown | @uiw/react-md-editor | Notes editing |
| Toasts | Sonner | Notifications |

---

## Directory quick map
```
app/                     Next.js pages + API routes
components/layout/       Sidebar, TopBar, QuickCapture
components/modules/      One folder per module
components/ai/           ChatPanel, AiTagBadge, AiSummary
components/dashboard/    Stats, Chart, Feed, Digest
components/shared/       Search, Tags, Markdown, etc.
lib/db/                  DB connection + queries
lib/ai/                  Ollama client + prompts + RAG
types/index.ts           All TypeScript interfaces
~/second-brain/data/     brain.db lives here
~/second-brain/config/   settings.json lives here
```

---

## Ollama endpoints the app uses
```
GET  http://localhost:11434/api/tags         → list models
POST http://localhost:11434/api/generate     → single-shot (stream:false)
POST http://localhost:11434/api/chat         → streaming chat
GET  http://localhost:11434/api/ps           → running models
```

Response field for generate: `data.response`  
Response field for chat stream: `data.message.content` (per chunk)

---

## API routes quick map
```
GET/POST  /api/notes
GET/PUT/DELETE /api/notes/[id]
GET/POST  /api/links
GET/POST  /api/people
GET/POST  /api/tasks
GET/POST  /api/reading
GET/POST  /api/watching
GET/POST  /api/inbox

POST      /api/ai              { task, content, model }
POST      /api/ai/chat         streaming SSE
GET       /api/search?q=       FTS5 all modules
GET       /api/dashboard       stats + chart + feed
GET       /api/graph           nodes + edges
GET       /api/export          full JSON
GET       /api/ollama/models   available models
```

---

## Module colours (for charts + badges)
```
Notes:    #6366f1  indigo
Links:    #0ea5e9  sky
People:   #f59e0b  amber
Tasks:    #ef4444  red
Reading:  #22c55e  green
Watching: #a855f7  purple
```

---

## Task statuses (Kanban columns left→right)
`inbox` → `next` → `doing` → `someday` | `done`

---

## AI tasks and what they return
| Task | Input | Returns |
|------|-------|---------|
| autoTag | note/link content | string[] of tags |
| summariseUrl | title + description + body | 2-sentence string |
| categorise | raw capture text | ItemType string |
| dailyDigest | recent activity JSON | markdown bullet list |
| relatedItems | item + candidates | string[] of IDs |
| breakDownTask | task title + description | string[] of sub-tasks |

---

## Keyboard shortcuts
```
Ctrl+K           Quick capture modal
Ctrl+Shift+F     Global search
Ctrl+/           Toggle AI chat panel
Ctrl+B           Toggle sidebar
Esc              Close any modal
G → H            Go Home
G → N            Notes
G → L            Links
G → P            People
G → T            Tasks
G → R            Reading
G → W            Watching
```

---

## Data location
```bash
~/second-brain/
├── data/brain.db          # All your data
├── config/settings.json   # App settings + AI prompts
└── exports/               # JSON exports
```

---

## Commands to remember
```bash
# Start everything
ollama serve &             # terminal 1
cd ~/second-brain/app && pnpm dev   # terminal 2

# Pull a model
ollama pull llama3.2:3b

# Test Ollama
curl http://localhost:11434/api/tags

# Backup your brain
cp ~/second-brain/data/brain.db ~/second-brain/exports/backup-$(date +%Y%m%d).db

# Export via app
curl http://localhost:3000/api/export > ~/second-brain/exports/export-$(date +%Y%m%d).json
```

---

## If something breaks
1. **AI not working** → `curl http://localhost:11434/api/tags` — is Ollama running?
2. **DB errors** → check `~/second-brain/data/` exists and is writable
3. **Port conflict** → `pnpm dev -- --port 3001`
4. **Model too slow** → switch to `llama3.2:1b` in Settings
5. **Out of memory** → use `ollama rm bigmodel` and pull smaller one
