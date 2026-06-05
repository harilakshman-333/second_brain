# Technical Architecture Document
## Project: Second Brain

**Version:** 1.0  
**Stack:** Next.js 14 · SQLite (better-sqlite3) · Ollama · Tailwind CSS · shadcn/ui

---

## 1. Project Structure

```
second-brain/
├── app/                          # Next.js App Router
│   ├── (dashboard)/
│   │   ├── page.tsx              # Home / Dashboard
│   │   ├── notes/
│   │   │   ├── page.tsx          # Notes list
│   │   │   └── [id]/page.tsx     # Note detail
│   │   ├── links/page.tsx
│   │   ├── people/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── tasks/page.tsx
│   │   ├── reading/page.tsx
│   │   ├── watching/page.tsx
│   │   ├── inbox/page.tsx
│   │   ├── chat/page.tsx
│   │   ├── graph/page.tsx
│   │   └── settings/page.tsx
│   ├── api/
│   │   ├── ai/
│   │   │   ├── route.ts          # Proxy to Ollama /api/generate
│   │   │   └── chat/route.ts     # Streaming chat to Ollama /api/chat
│   │   ├── notes/route.ts        # GET list, POST create
│   │   ├── notes/[id]/route.ts   # GET, PUT, DELETE
│   │   ├── links/route.ts
│   │   ├── links/[id]/route.ts
│   │   ├── people/route.ts
│   │   ├── people/[id]/route.ts
│   │   ├── tasks/route.ts
│   │   ├── tasks/[id]/route.ts
│   │   ├── reading/route.ts
│   │   ├── reading/[id]/route.ts
│   │   ├── watching/route.ts
│   │   ├── watching/[id]/route.ts
│   │   ├── inbox/route.ts
│   │   ├── search/route.ts       # FTS5 global search
│   │   ├── graph/route.ts        # Returns nodes + edges
│   │   ├── dashboard/route.ts    # Aggregated stats
│   │   ├── export/route.ts       # Full JSON export
│   │   └── ollama/
│   │       └── models/route.ts   # Lists available Ollama models
│   └── layout.tsx
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── QuickCapture.tsx      # Floating modal
│   ├── dashboard/
│   │   ├── StatsCards.tsx
│   │   ├── ActivityFeed.tsx
│   │   ├── ActivityChart.tsx     # Recharts line chart
│   │   └── DailyDigest.tsx
│   ├── modules/
│   │   ├── notes/NoteCard.tsx
│   │   ├── links/LinkCard.tsx
│   │   ├── people/PersonCard.tsx
│   │   ├── tasks/TaskRow.tsx
│   │   ├── reading/ReadingCard.tsx
│   │   └── watching/WatchCard.tsx
│   ├── ai/
│   │   ├── ChatPanel.tsx         # Slide-out chat sidebar
│   │   ├── AiTagBadge.tsx        # Shows AI-suggested tags
│   │   └── AiSummary.tsx         # Inline AI summary block
│   ├── shared/
│   │   ├── SearchModal.tsx       # Cmd+Shift+F global search
│   │   ├── TagInput.tsx
│   │   ├── MarkdownEditor.tsx
│   │   ├── StatusBadge.tsx
│   │   └── EmptyState.tsx
│   └── graph/
│       └── GraphView.tsx         # D3 / SVG knowledge graph
├── lib/
│   ├── db/
│   │   ├── index.ts              # DB connection singleton
│   │   ├── schema.ts             # CREATE TABLE statements
│   │   └── queries/
│   │       ├── notes.ts
│   │       ├── links.ts
│   │       ├── people.ts
│   │       ├── tasks.ts
│   │       ├── reading.ts
│   │       ├── watching.ts
│   │       └── search.ts
│   ├── ai/
│   │   ├── client.ts             # Ollama fetch wrapper
│   │   ├── prompts.ts            # All system prompts (customisable)
│   │   └── rag.ts                # FTS5-based context retrieval
│   ├── url-meta.ts               # Fetch title + description from URL
│   └── settings.ts               # Read/write settings.json
├── hooks/
│   ├── useSearch.ts
│   ├── useCapture.ts
│   └── useAiChat.ts
├── types/
│   └── index.ts                  # All shared TypeScript types
├── public/
├── package.json
├── tailwind.config.ts
├── next.config.ts
└── tsconfig.json
```

---

## 2. Database Schema

All tables live in a single SQLite file at `~/second-brain/data/brain.db`.

```sql
-- Notes
CREATE TABLE notes (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  title       TEXT NOT NULL,
  body        TEXT DEFAULT '',
  source      TEXT,
  tags        TEXT DEFAULT '[]',      -- JSON array
  links       TEXT DEFAULT '[]',      -- JSON array of item IDs
  ai_summary  TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Links / Bookmarks
CREATE TABLE links (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  url         TEXT NOT NULL UNIQUE,
  title       TEXT,
  description TEXT,
  ai_summary  TEXT,
  category    TEXT,
  tags        TEXT DEFAULT '[]',
  status      TEXT DEFAULT 'unread',  -- unread | read | archived
  favicon_url TEXT,
  domain      TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  read_at     INTEGER
);

-- People CRM
CREATE TABLE people (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  name             TEXT NOT NULL,
  photo_url        TEXT,
  email            TEXT,
  company          TEXT,
  role             TEXT,
  how_we_met       TEXT,
  notes            TEXT DEFAULT '',
  tags             TEXT DEFAULT '[]',
  last_contact_at  INTEGER,
  created_at       INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at       INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Tasks
CREATE TABLE tasks (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  title        TEXT NOT NULL,
  description  TEXT DEFAULT '',
  status       TEXT DEFAULT 'inbox', -- inbox | next | doing | done | someday
  priority     INTEGER DEFAULT 2,    -- 1 high | 2 medium | 3 low
  project      TEXT,
  due_date     INTEGER,
  tags         TEXT DEFAULT '[]',
  linked_items TEXT DEFAULT '[]',    -- JSON array of {type, id}
  created_at   INTEGER NOT NULL DEFAULT (unixepoch()),
  completed_at INTEGER,
  updated_at   INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Reading List
CREATE TABLE reading (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  title       TEXT NOT NULL,
  url         TEXT,
  author      TEXT,
  type        TEXT DEFAULT 'article', -- book | article | paper | newsletter
  status      TEXT DEFAULT 'want',    -- want | reading | done
  rating      INTEGER,               -- 1-5
  notes       TEXT DEFAULT '',
  tags        TEXT DEFAULT '[]',
  ai_summary  TEXT,
  added_at    INTEGER NOT NULL DEFAULT (unixepoch()),
  finished_at INTEGER
);

-- Watch List
CREATE TABLE watching (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  title        TEXT NOT NULL,
  url          TEXT,
  creator      TEXT,
  type         TEXT DEFAULT 'video',  -- video | course | documentary | show
  duration_mins INTEGER,
  status       TEXT DEFAULT 'want',   -- want | watching | done
  rating       INTEGER,
  notes        TEXT DEFAULT '',
  tags         TEXT DEFAULT '[]',
  added_at     INTEGER NOT NULL DEFAULT (unixepoch()),
  finished_at  INTEGER
);

-- Inbox (quick capture, unprocessed)
CREATE TABLE inbox (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  content    TEXT NOT NULL,
  type       TEXT,                    -- AI detects: note | link | task | person | reading | watching
  processed  INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Activity log (for dashboard feed + chart)
CREATE TABLE activity (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  action     TEXT NOT NULL,           -- created | updated | deleted | completed
  item_type  TEXT NOT NULL,           -- notes | links | people | tasks | reading | watching
  item_id    TEXT NOT NULL,
  item_title TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Relations (manual + AI-detected links between any two items)
CREATE TABLE relations (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  from_type  TEXT NOT NULL,
  from_id    TEXT NOT NULL,
  to_type    TEXT NOT NULL,
  to_id      TEXT NOT NULL,
  strength   REAL DEFAULT 1.0,        -- AI confidence 0.0-1.0
  source     TEXT DEFAULT 'manual',   -- manual | ai
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE(from_type, from_id, to_type, to_id)
);

-- FTS5 virtual tables for search (populated by triggers)
CREATE VIRTUAL TABLE notes_fts USING fts5(title, body, tags, content=notes, content_rowid=rowid);
CREATE VIRTUAL TABLE links_fts USING fts5(title, description, tags, content=links, content_rowid=rowid);
CREATE VIRTUAL TABLE people_fts USING fts5(name, company, role, notes, content=people, content_rowid=rowid);
CREATE VIRTUAL TABLE tasks_fts USING fts5(title, description, project, content=tasks, content_rowid=rowid);
CREATE VIRTUAL TABLE reading_fts USING fts5(title, author, notes, content=reading, content_rowid=rowid);
CREATE VIRTUAL TABLE watching_fts USING fts5(title, creator, notes, content=watching, content_rowid=rowid);
```

---

## 3. API Routes

All routes follow the same pattern:

```
GET    /api/[module]           → list (with ?q=search&tags=x&status=y)
POST   /api/[module]           → create
GET    /api/[module]/[id]      → single item
PUT    /api/[module]/[id]      → update
DELETE /api/[module]/[id]      → delete
```

**Special routes:**

```
POST   /api/ai                 → single-shot AI task (tag, summarise, categorise)
POST   /api/ai/chat            → streaming chat (SSE)
GET    /api/search?q=          → FTS5 global search, returns grouped results
GET    /api/dashboard          → stats + recent activity + weekly chart data
GET    /api/graph              → all nodes + edges for graph view
GET    /api/export             → full JSON dump of all data
POST   /api/import             → restore from JSON dump
GET    /api/ollama/models      → runs `ollama list` and returns model names
```

---

## 4. Ollama Integration

### Connection
```typescript
// lib/ai/client.ts
const OLLAMA_BASE = 'http://localhost:11434'

export async function ollamaGenerate(prompt: string, model: string) {
  const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false })
  })
  const data = await res.json()
  return data.response as string
}

export async function ollamaChat(messages: ChatMessage[], model: string) {
  // Returns a ReadableStream for SSE streaming
  return fetch(`${OLLAMA_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: true })
  })
}
```

### Checking Ollama is running
```typescript
export async function checkOllama(): Promise<boolean> {
  try {
    const res = await fetch('http://localhost:11434/api/tags', { signal: AbortSignal.timeout(2000) })
    return res.ok
  } catch {
    return false
  }
}
```

### Model recommendations (document in Settings UI)

| Model | RAM needed | Speed | Quality | Best for |
|-------|-----------|-------|---------|----------|
| `llama3.2:1b` | 1 GB | Very fast | Basic | Low-end hardware |
| `llama3.2:3b` | 2 GB | Fast | Good | Default recommendation |
| `llama3.1:8b` | 5 GB | Moderate | Great | Best quality |
| `mistral:7b` | 4 GB | Fast | Great | Alternative |
| `gemma3:4b` | 3 GB | Fast | Good | Lightweight |

---

## 5. AI Prompts Architecture

All prompts are stored in `config/settings.json` and editable via the Settings UI.
Default prompts live in `lib/ai/prompts.ts`.

```typescript
// lib/ai/prompts.ts

export const PROMPTS = {
  autoTag: (content: string, existingTags: string[]) => `
You are a personal knowledge assistant. Analyse this content and suggest 2-5 relevant tags.
Prefer tags from this existing list if they fit: ${existingTags.join(', ')}.
Return ONLY a JSON array of tag strings, nothing else. Example: ["design", "typography", "tools"]

Content: ${content}
  `.trim(),

  summariseUrl: (title: string, description: string, body: string) => `
Summarise this web page in exactly 2 sentences. Be specific and factual. No filler phrases.

Title: ${title}
Description: ${description}
Content excerpt: ${body.slice(0, 1000)}
  `.trim(),

  categorise: (content: string) => `
Classify this item into ONE of these types: note, link, task, person, reading, watching.
Return ONLY the type word, nothing else.

Content: ${content}
  `.trim(),

  dailyDigest: (recentItems: string) => `
You are a personal assistant. Based on the user's recent activity, write a friendly morning digest
in 3-5 bullet points. Highlight what was added, what tasks are pending, and suggest one thing to focus on today.
Be concise and personal. Use plain language.

Recent activity:
${recentItems}
  `.trim(),

  chatSystem: (context: string) => `
You are the user's personal second brain assistant. You have access to their notes, bookmarks, people, tasks, 
reading list, and watch list. Answer questions naturally and helpfully.
If you don't know something or it's not in their data, say so clearly.

Current data context:
${context}
  `.trim(),

  relatedItems: (item: string, candidates: string) => `
Given this item and a list of candidates, return the IDs of the top 3 most related candidates.
Return ONLY a JSON array of ID strings. Example: ["abc123", "def456"]

Item: ${item}

Candidates:
${candidates}
  `.trim(),
}
```

---

## 6. RAG Strategy (v1 — FTS5)

For the chat interface, we retrieve relevant records before calling Ollama:

```typescript
// lib/ai/rag.ts
export async function buildContext(query: string, db: Database): Promise<string> {
  const tables = ['notes', 'links', 'people', 'tasks', 'reading', 'watching']
  const results: string[] = []

  for (const table of tables) {
    const rows = db.prepare(`
      SELECT * FROM ${table}_fts 
      WHERE ${table}_fts MATCH ? 
      LIMIT 3
    `).all(query)

    for (const row of rows) {
      results.push(`[${table.toUpperCase()}] ${JSON.stringify(row)}`)
    }
  }

  return results.slice(0, 10).join('\n\n')
}
```

---

## 7. Key Implementation Notes

### DB connection singleton (avoid multiple open connections)
```typescript
// lib/db/index.ts
import Database from 'better-sqlite3'
import path from 'path'
import os from 'os'

const DB_PATH = path.join(os.homedir(), 'second-brain', 'data', 'brain.db')

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    initSchema(db)
  }
  return db
}
```

### Activity logging (call after every write)
```typescript
export function logActivity(db: Database, action: string, itemType: string, itemId: string, itemTitle: string) {
  db.prepare(`
    INSERT INTO activity (action, item_type, item_id, item_title) 
    VALUES (?, ?, ?, ?)
  `).run(action, itemType, itemId, itemTitle)
}
```

### URL metadata fetching
```typescript
// lib/url-meta.ts
export async function fetchUrlMeta(url: string) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(5000) })
  const html = await res.text()
  const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? ''
  const description = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i)?.[1] ?? ''
  const domain = new URL(url).hostname
  const favicon = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`
  return { title: title.trim(), description: description.trim(), domain, favicon }
}
```

---

## 8. Environment & Config

No `.env` file needed — everything is local. Configuration lives in `~/second-brain/config/settings.json`:

```json
{
  "ollamaModel": "llama3.2:3b",
  "ollamaBaseUrl": "http://localhost:11434",
  "theme": "dark",
  "prompts": {
    "autoTag": "...",
    "summariseUrl": "...",
    "chatSystem": "..."
  },
  "customFields": {
    "notes": [],
    "links": [],
    "people": [],
    "tasks": []
  }
}
```

---

## 9. Performance Considerations

- `better-sqlite3` is synchronous but extremely fast for single-user local use
- All AI calls are async; use `Promise.all` where multiple AI tasks can run in parallel
- FTS5 search returns in <5ms on typical second brain data volumes
- Dashboard stats query uses `GROUP BY` on the `activity` table — add index on `created_at`
- Large note bodies: truncate to 2000 chars before sending to Ollama

---

## 10. Error Handling Patterns

```typescript
// If Ollama is not running, gracefully degrade:
// - Skip auto-tagging (save item without tags)
// - Show "AI unavailable" in chat panel
// - Show "Start Ollama" instructions in Settings

// Wrap every Ollama call:
try {
  const result = await ollamaGenerate(prompt, model)
  return result
} catch (err) {
  console.error('[AI] Ollama error:', err)
  return null  // Caller handles null = AI unavailable
}
```
