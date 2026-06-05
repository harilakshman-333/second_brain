# Build Plan — Vibe Coding Sprints
## Project: Second Brain

**Approach:** Build incrementally. Each sprint produces something that runs and is useful.  
Never build everything before testing anything.

---

## Prerequisites (do this first)

```bash
# 1. Check Node.js version (need 20+)
node --version

# 2. Install pnpm if not already
npm install -g pnpm

# 3. Check Ollama is installed and running
ollama --version
ollama list         # see what models you have

# 4. Pull a recommended model if you have none
ollama pull llama3.2:3b     # ~2GB, good balance of speed/quality
# or
ollama pull mistral:7b      # ~4GB, excellent quality

# 5. Test Ollama is running
curl http://localhost:11434/api/tags

# 6. Create data directory
mkdir -p ~/second-brain/data
mkdir -p ~/second-brain/config
mkdir -p ~/second-brain/exports
```

---

## Sprint 0 — Project Scaffold (30 min)

**Goal:** Running Next.js app with sidebar layout and empty pages.

```bash
# Create the project
cd ~/second-brain
pnpm create next-app@latest app --typescript --tailwind --eslint --app --src-dir no --import-alias "@/*"
cd app

# Add dependencies
pnpm add better-sqlite3 @types/better-sqlite3
pnpm add @uiw/react-md-editor
pnpm add recharts
pnpm add sonner
pnpm add @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities

# Add shadcn/ui
npx shadcn@latest init
# Choose: Default style, Zinc base colour, CSS variables yes

# Add shadcn components
npx shadcn@latest add button input textarea badge card separator sheet dialog select switch tabs scroll-area skeleton tooltip dropdown-menu command
```

**What to build:**
- [ ] `app/layout.tsx` — shell with sidebar + topbar
- [ ] `components/layout/Sidebar.tsx` — nav links (all pointing to placeholder pages)
- [ ] `components/layout/TopBar.tsx` — search bar placeholder + icons
- [ ] All 8 route pages (`/`, `/notes`, `/links`, etc.) — each just renders `<h1>Module Name</h1>`
- [ ] Global CSS with colour variables from the UI spec
- [ ] Dark mode enabled (class strategy in Tailwind)

**Done when:** `pnpm dev` starts, sidebar shows, navigation works, dark mode works.

---

## Sprint 1 — Database Foundation (1 hour)

**Goal:** SQLite connected, all tables created, basic CRUD for Notes working end-to-end.

**What to build:**
- [ ] `lib/db/index.ts` — DB singleton with WAL mode
- [ ] `lib/db/schema.ts` — all CREATE TABLE statements (copy from architecture doc)
- [ ] Run schema on startup (call `initSchema()` in `getDb()`)
- [ ] `lib/db/queries/notes.ts` — `getAllNotes()`, `getNoteById()`, `createNote()`, `updateNote()`, `deleteNote()`
- [ ] `app/api/notes/route.ts` — GET list, POST create
- [ ] `app/api/notes/[id]/route.ts` — GET, PUT, DELETE
- [ ] `app/notes/page.tsx` — fetch from API and render a simple list

**Done when:** You can POST a note via `curl` and see it in the browser list.

```bash
# Test it:
curl -X POST http://localhost:3000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"My first note","body":"Hello brain"}'
```

---

## Sprint 2 — Notes Module Full UI (2 hours)

**Goal:** Complete Notes CRUD with rich UI.

**What to build:**
- [ ] `components/modules/notes/NoteCard.tsx` — card with title, preview, tags, date
- [ ] `components/shared/TagInput.tsx` — input that adds/removes tag chips
- [ ] Add/Edit note in a `Sheet` slide-over panel (not a new page)
- [ ] `components/shared/MarkdownEditor.tsx` — wrap `@uiw/react-md-editor`
- [ ] Delete note with confirm dialog
- [ ] Optimistic UI: add card immediately on create, remove on delete
- [ ] Empty state for Notes module
- [ ] Loading skeletons

**Done when:** Full Notes CRUD works, feels polished, no jarring flashes.

---

## Sprint 3 — Ollama Integration (1.5 hours)

**Goal:** AI auto-tags notes on save. Chat panel works.

**What to build:**
- [ ] `lib/ai/client.ts` — `ollamaGenerate()`, `ollamaChat()`, `checkOllama()`
- [ ] `lib/ai/prompts.ts` — all default prompts
- [ ] `app/api/ai/route.ts` — single-shot AI endpoint (POST `{task, content, model}`)
- [ ] `app/api/ai/chat/route.ts` — streaming SSE endpoint
- [ ] `app/api/ollama/models/route.ts` — returns available models
- [ ] After note save: call `/api/ai` with `autoTag` task, update note tags silently
- [ ] `components/layout/TopBar.tsx` — add AI chat toggle button
- [ ] `components/ai/ChatPanel.tsx` — slide-out panel with streaming chat
- [ ] `hooks/useAiChat.ts` — manages messages, calls streaming endpoint
- [ ] Status indicator in sidebar: green dot if Ollama is running

**IMPORTANT — tell your vibe coder:**
> The Ollama API does NOT require an API key. The base URL is always `http://localhost:11434`. For single-shot responses use `POST /api/generate` with `stream: false`. For chat use `POST /api/chat` with `stream: true`. Parse SSE line by line — each line is `data: {...}` where the JSON has a `response` field (generate) or `message.content` field (chat).

**Done when:** Save a note → tags appear automatically within 2-3 seconds. Chat panel opens and answers "what notes do I have?".

---

## Sprint 4 — Links Module (1.5 hours)

**Goal:** Full Links module with URL auto-fetch and AI summary.

**What to build:**
- [ ] `lib/url-meta.ts` — fetch title, description, domain, favicon
- [ ] `lib/db/queries/links.ts` + API routes
- [ ] `components/modules/links/LinkCard.tsx`
- [ ] On URL paste in capture form: auto-fetch meta + call AI summarise
- [ ] Status chip cycling (unread → read → archived)
- [ ] Filter by status (tab pills)
- [ ] Category badge (AI-generated)

**Done when:** Paste a URL, it fetches the title and generates a summary without you doing anything.

---

## Sprint 5 — Tasks Kanban (2 hours)

**Goal:** Working Kanban board with drag-and-drop.

**What to build:**
- [ ] `lib/db/queries/tasks.ts` + API routes
- [ ] `app/tasks/page.tsx` — 5-column Kanban layout
- [ ] `components/modules/tasks/TaskCard.tsx` — draggable card
- [ ] DnD setup with `@dnd-kit` — drag between columns updates status
- [ ] Priority colour on left border
- [ ] Due date display (red if overdue)
- [ ] "Break it down" button → AI generates 3-5 sub-tasks as checklist

**Done when:** Drag a task from Inbox to Doing. It stays there on refresh.

---

## Sprint 6 — People, Reading, Watching (2 hours)

**Goal:** Remaining 3 modules functional.

**What to build:**
- [ ] DB queries + API routes for all three
- [ ] `PersonCard.tsx`, `ReadingCard.tsx`, `WatchCard.tsx`
- [ ] Last-contact colour coding for People
- [ ] Status tabs for Reading + Watching (Want / In Progress / Done)
- [ ] Star rating component (reusable)
- [ ] YouTube URL detection for Watching (extract video ID for thumbnail)

---

## Sprint 7 — Dashboard (1.5 hours)

**Goal:** Rich home page with stats, chart, and activity feed.

**What to build:**
- [ ] `app/api/dashboard/route.ts` — returns: counts per module, this-week deltas, 30-day activity data, last 10 activity items
- [ ] `components/dashboard/StatsCards.tsx` — 6 module stat cards
- [ ] `components/dashboard/ActivityChart.tsx` — Recharts `AreaChart` stacked by module
- [ ] `components/dashboard/ActivityFeed.tsx` — scrollable list
- [ ] `components/dashboard/DailyDigest.tsx` — AI morning summary card
- [ ] Log activity in DB on every create/update/delete/complete

**Done when:** Dashboard shows real numbers, chart renders, daily digest generates.

---

## Sprint 8 — Quick Capture + Global Search (1.5 hours)

**Goal:** Ctrl+K capture and Ctrl+Shift+F search.

**What to build:**
- [ ] `components/layout/QuickCapture.tsx` — modal triggered by Ctrl+K
- [ ] URL detection logic (regex)
- [ ] AI categorisation call on capture
- [ ] Inbox page: list unprocessed captures, button to move to correct module
- [ ] `app/api/search/route.ts` — FTS5 across all modules
- [ ] `components/shared/SearchModal.tsx` — shadcn `Command` component, grouped results
- [ ] Global keyboard shortcut listeners in layout

**Done when:** Ctrl+K opens capture, Ctrl+Shift+F finds items across all modules.

---

## Sprint 9 — Knowledge Graph (1 hour)

**Goal:** Visual graph of connections.

**What to build:**
- [ ] `app/api/graph/route.ts` — returns nodes + edges from `relations` table + all items
- [ ] `components/graph/GraphView.tsx` — D3 force-directed graph
  - Nodes coloured by module type
  - Click node → opens item in slide-over
  - Hover shows title tooltip
- [ ] AI relation detection: after saving any item, check for related items via FTS5 + AI

**Done when:** Graph page renders your items as a connected visual web.

---

## Sprint 10 — Settings + RAG + Polish (2 hours)

**Goal:** Settings page, improved AI context, final polish.

**What to build:**
- [ ] `app/api/ollama/models/route.ts`
- [ ] `app/settings/page.tsx` — full settings page (all sections from UI spec)
- [ ] `lib/settings.ts` — read/write `settings.json`
- [ ] `lib/ai/rag.ts` — FTS5 context retrieval for chat
- [ ] Inject retrieved context into chat system prompt
- [ ] `app/api/export/route.ts` — full JSON dump
- [ ] `app/api/import/route.ts` — restore from JSON
- [ ] Responsive sidebar (collapse to icons)
- [ ] All keyboard shortcuts
- [ ] Sonner toast notifications throughout
- [ ] Final dark mode pass: check every component

---

## Suggested Prompts for Your Vibe Coder

Use these as starting points when prompting your AI coding assistant:

### Sprint 0
> "Create a Next.js 14 app with App Router, Tailwind CSS, and shadcn/ui. Build a two-column layout: a 240px sidebar on the left with navigation links and a main content area. The sidebar should have sections: Capture (Inbox), Modules (Notes, Links, People, Tasks, Reading, Watching), and Tools (Graph, Chat AI, Settings). Use dark mode by default. Navigation links should use Next.js Link. Create empty placeholder pages for each route."

### Sprint 1 (DB)
> "Set up better-sqlite3 in a Next.js 14 App Router project. Create a singleton DB connection at ~/second-brain/data/brain.db with WAL mode enabled. Create the following tables: [paste schema from architecture doc]. Create CRUD functions for Notes and expose them as Next.js API routes at /api/notes and /api/notes/[id]."

### Sprint 3 (Ollama)
> "Add Ollama integration to this Next.js app. Ollama runs locally at http://localhost:11434 with no API key. Create lib/ai/client.ts with two functions: ollamaGenerate(prompt, model) for single-shot responses using POST /api/generate with stream:false, and ollamaChat(messages, model) that returns a streaming Response using POST /api/chat with stream:true. Create a /api/ai/chat route that streams the response back to the browser as SSE. Create a ChatPanel component that opens as a slide-out sheet and displays streamed messages."

### Sprint 5 (Kanban)
> "Build a Kanban board for tasks using @dnd-kit. There are 5 columns: Inbox, Next, Doing, Someday, Done. Each task card is draggable between columns. When dropped in a new column, call PUT /api/tasks/[id] to update the status. Task cards show: title, priority (as a left border colour: red=high, amber=medium, gray=low), due date (red if overdue), and a tag list."

---

## File to Read When Stuck

- Ollama API docs: https://github.com/ollama/ollama/blob/main/docs/api.md
- better-sqlite3 docs: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md
- shadcn/ui components: https://ui.shadcn.com/docs/components
- @dnd-kit: https://docs.dndkit.com

---

## Quick Start After All Sprints

```bash
# Terminal 1: Start Ollama
ollama serve

# Terminal 2: Start the app
cd ~/second-brain/app
pnpm dev

# Open browser
xdg-open http://localhost:3000
```
