# Product Requirements Document
## Project: Second Brain — Personal Knowledge OS

**Version:** 1.0  
**Status:** Ready for development  
**Stack:** Next.js · SQLite · Ollama (local LLM) · Linux

---

## 1. Vision

A self-hosted, AI-powered personal knowledge operating system that runs entirely on your local machine. No cloud, no subscriptions, no data leaving your network. Everything you know, save, read, watch, and plan — in one place, queryable in plain English via a local LLM running through Ollama.

---

## 2. Goals

- **Zero cost to run** — all AI via Ollama, all data via local SQLite
- **Full data ownership** — everything lives in `~/second-brain/data/`
- **AI-first** — the LLM auto-categorises, summarises, and links items; you just capture
- **Rich dashboard** — stats, charts, activity feed, not a bare-bones tool
- **Highly customisable** — themes, custom fields per module, configurable AI prompts
- **Vibe-code friendly** — clean separation of concerns, predictable file structure

---

## 3. Non-Goals (v1)

- No mobile app (web-responsive is fine for occasional mobile use)
- No multi-user support
- No cloud sync
- No browser extension (manual URL paste is fine for v1; extension is v2)
- No real-time collaboration

---

## 4. Users

Single user: you. The app has no auth in v1 (localhost only). A simple PIN-lock option can be added in v2.

---

## 5. Modules

### 5.1 Knowledge Notes
Store ideas, concepts, highlights, and evergreen notes.

**Fields:** title, body (Markdown), tags (AI-suggested), source, created_at, updated_at, linked_items[]

**AI behaviour:**
- Auto-suggest tags on save
- Auto-link to related existing notes
- Summarise long notes on demand

---

### 5.2 Link Bookmarks
Save and organise URLs.

**Fields:** url, title (auto-fetched), description (AI-generated), tags (AI-suggested), favicon, domain, status (unread/read/archived), created_at

**AI behaviour:**
- Auto-fetch page title and meta description on paste
- Generate a 2-sentence AI summary of the page content
- Auto-categorise into a topic (e.g. "Design", "Tech", "Business")

---

### 5.3 People CRM
Lightweight relationship manager — not contacts, but context.

**Fields:** name, photo_url, how_we_met, company, role, email, notes (Markdown), tags, last_contact_date, created_at

**AI behaviour:**
- Suggest follow-up reminders based on last_contact_date
- Surface relevant notes/links connected to this person

---

### 5.4 Tasks / To-do
GTD-inspired task list tied to the rest of the brain.

**Fields:** title, description, status (inbox/next/doing/done/someday), priority (1-3), due_date, project, linked_items[], tags, created_at, completed_at

**AI behaviour:**
- Auto-assign priority based on title language
- Suggest which project a task belongs to
- Generate sub-task breakdown on demand

---

### 5.5 To-Read List
Books, articles, papers, newsletters.

**Fields:** title, url, author, type (book/article/paper/newsletter), status (want/reading/done), rating (1-5), notes, tags (AI), added_at, finished_at

**AI behaviour:**
- Auto-detect type from URL or title
- Suggest tags and category
- Generate a summary after you mark it as done (from your notes)

---

### 5.6 To-Watch List
Videos, courses, documentaries, shows.

**Fields:** title, url, channel/creator, type (video/course/documentary/show), duration_mins, status (want/watching/done), rating (1-5), notes, tags (AI), added_at, finished_at

**AI behaviour:**
- Auto-detect type and extract metadata from YouTube/Vimeo URLs
- Suggest tags and category

---

## 6. Cross-Cutting Features

### 6.1 Universal Quick-Capture Inbox
- A persistent floating button (bottom-right) opens a capture modal
- Keyboard shortcut: `Cmd/Ctrl + K`
- Paste a URL → auto-detects as link or media
- Type text → goes to inbox as note
- AI processes and categorises inbox items in the background
- Inbox badge count shown in sidebar

### 6.2 AI Chat Interface
- Sidebar panel: "Ask your brain"
- Powered by Ollama (local LLM)
- Can answer questions across all modules: *"What articles did I save about typography?"* / *"Who do I know at Stripe?"* / *"What tasks are overdue?"*
- Context is built from relevant DB records, not the full DB (RAG-lite)
- Chat history persisted per session

### 6.3 Global Search
- Instant full-text search across all modules
- Keyboard shortcut: `Cmd/Ctrl + Shift + F`
- Results grouped by module type
- Fuzzy matching

### 6.4 Knowledge Graph (v1: simple, v2: interactive)
- Visual graph of connections between items
- Nodes = items, edges = AI-detected relationships and manual links
- v1: static SVG render on demand; v2: interactive D3 graph

### 6.5 Dashboard (Home)
- Activity feed: last 10 items added/updated across all modules
- Stats cards: total items per module, items added this week
- Charts: activity over time (last 30 days), module breakdown (donut)
- "Daily digest" card: AI-generated morning summary (3-5 bullets from recent activity)
- Quick-add shortcuts per module

### 6.6 Settings
- Ollama model selector (lists models from `ollama list`)
- AI prompt customisation (edit the system prompts used per module)
- Custom fields per module (add/remove extra fields)
- Theme: light / dark / system
- Data export (full JSON dump)
- Data import (JSON)

---

## 7. AI Integration Architecture

All AI calls go through a single `/api/ai` Next.js API route, which proxies to Ollama running on `http://localhost:11434`.

**Ollama endpoint used:** `POST /api/generate` (non-streaming) and `POST /api/chat` (streaming for chat panel)

**Model:** Configurable. Default recommendation: `llama3.2` or `mistral` (fast on CPU). For better quality: `llama3.1:8b`.

**AI tasks and their prompt types:**

| Task | Type | Trigger |
|------|------|---------|
| Auto-tag item | Single-shot | On save |
| Summarise URL | Single-shot | On link paste |
| Categorise inbox item | Single-shot | On capture |
| Chat query | Streaming chat | User sends message |
| Daily digest | Single-shot | Page load / manual refresh |
| Suggest related items | Single-shot | On item open |
| Generate sub-tasks | Single-shot | User clicks "break down" |

**RAG strategy (lightweight):**
- No vector DB in v1 — use SQLite FTS5 (full-text search) to retrieve top-5 relevant records
- Inject retrieved records as context into the chat prompt
- v2: add `sqlite-vec` or Chroma for true semantic search

---

## 8. Technical Stack

| Layer | Technology | Reason |
|-------|-----------|--------|
| Frontend | Next.js 14 (App Router) | React-based, full-stack, API routes built-in |
| UI | Tailwind CSS + shadcn/ui | Fast, customisable, great dark mode |
| Charts | Recharts | React-native, lightweight |
| Database | SQLite via `better-sqlite3` | Zero config, single file, fast, local |
| AI | Ollama REST API | Local LLM, free, no API key |
| Search | SQLite FTS5 | Built into SQLite, no extra dependencies |
| Package manager | pnpm | Fast, disk-efficient |
| Runtime | Node.js 20+ | LTS, stable |

---

## 9. Data Storage

All data lives in `~/second-brain/`:

```
~/second-brain/
├── data/
│   ├── brain.db          # SQLite database (all modules)
│   └── uploads/          # User-uploaded files/images
├── config/
│   └── settings.json     # User preferences, AI prompts
└── exports/              # JSON exports
```

The Next.js app itself lives in `~/second-brain/app/` (or wherever you clone it).

---

## 10. Success Criteria

- [ ] All 6 modules functional (CRUD)
- [ ] Quick-capture works for text and URLs
- [ ] AI auto-tags and summarises on save without manual action
- [ ] Chat answers basic questions about your data
- [ ] Dashboard shows real stats and charts
- [ ] App starts with `pnpm dev` and runs stably for a full day
- [ ] Full data export works
- [ ] Ollama model can be switched from Settings without restarting
