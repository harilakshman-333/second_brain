# UI/UX Specification
## Project: Second Brain

**Version:** 1.0  
**UI Stack:** Next.js · Tailwind CSS · shadcn/ui · Recharts

---

## 1. Design Principles

- **Rich but not bloated** — stats and charts everywhere, but nothing that doesn't earn its space
- **Dark-first** — default is dark mode; light mode is supported
- **Keyboard-driven** — power user shortcuts for everything
- **Instant feedback** — optimistic UI updates, loading skeletons, never blank screens
- **AI is invisible** — AI runs in the background; the user sees results, not spinners

---

## 2. Colour Palette

```
Background primary:   #0f0f0f  (dark) / #ffffff (light)
Background secondary: #1a1a1a  (dark) / #f5f5f5 (light)
Background tertiary:  #242424  (dark) / #ebebeb (light)
Border:               #2e2e2e  (dark) / #e0e0e0 (light)

Accent (brand):       #6366f1  (indigo-500)
Accent hover:         #818cf8  (indigo-400)

Text primary:         #f0f0f0  (dark) / #111111 (light)
Text secondary:       #a0a0a0  (dark) / #555555 (light)
Text muted:           #606060  (dark) / #999999 (light)

Success:  #22c55e
Warning:  #f59e0b
Danger:   #ef4444
Info:     #3b82f6

Module colours (used for badges + chart segments):
Notes:    #6366f1  (indigo)
Links:    #0ea5e9  (sky)
People:   #f59e0b  (amber)
Tasks:    #ef4444  (red)
Reading:  #22c55e  (green)
Watching: #a855f7  (purple)
```

---

## 3. Typography

```
Font family: Inter (Google Fonts) or system-ui fallback
Heading 1:  24px / 700
Heading 2:  18px / 600
Heading 3:  15px / 600
Body:       14px / 400
Small:      12px / 400
Mono:       13px / 400 (JetBrains Mono or monospace fallback)
```

---

## 4. Layout

### 4.1 Shell
```
┌────────────────────────────────────────────────────┐
│ TOPBAR  [Search]                    [Capture] [AI]  │
├──────────┬─────────────────────────────────────────┤
│          │                                         │
│ SIDEBAR  │  MAIN CONTENT AREA                      │
│  (240px) │                                         │
│          │                                         │
│          │                                         │
└──────────┴─────────────────────────────────────────┘
                           [Quick Capture FAB]
```

### 4.2 Sidebar
Width: 240px, collapsible to 56px (icon-only mode)

```
▸ Home (dashboard icon)
─────── CAPTURE ───────
▸ Inbox              [3]   ← badge = unprocessed count
─────── MODULES ───────
▸ Notes
▸ Links
▸ People
▸ Tasks
▸ Reading
▸ Watching
─────── TOOLS ──────────
▸ Graph
▸ Chat AI
▸ Settings
```

Active item: left border accent (3px indigo), background highlight.

### 4.3 Topbar
Height: 52px
- Left: Hamburger (collapse sidebar) + breadcrumb
- Centre: Search bar (triggers Cmd+Shift+F modal on focus)
- Right: Quick capture button + AI chat toggle

### 4.4 Quick Capture FAB
Floating action button, bottom-right, 52px circle, indigo background.
Click or Ctrl+K → opens capture modal.

---

## 5. Dashboard (Home) Layout

```
┌─────────────────────────────────────────────────────────┐
│ Good morning ✦  [Daily Digest card — AI generated]      │
├──────┬──────┬──────┬──────┬──────┬──────────────────────┤
│Notes │Links │People│Tasks │Read  │Watch                 │
│  42  │  128 │  31  │  14  │  67  │  23                  │
├──────┴──────┴──────┴──────┴──────┴──────────────────────┤
│ Activity last 30 days (line chart)                       │
│ ▂▃▄▅▃▂▅▆▇▅▄▃▅▆▇▆▅▄▃▂▁▂▃▄▅▆▇                           │
├──────────────────────────────┬──────────────────────────┤
│ Recent activity feed         │ Module breakdown (donut) │
│ ● Added link "..."  2m ago   │        ◕                 │
│ ● Completed task "..." 1h    │                          │
│ ● Added note "..."   3h      │                          │
└──────────────────────────────┴──────────────────────────┘
```

**Stats cards:** Each module gets a card showing count + "added this week" delta (e.g. "+3 this week" in green).

**Activity chart:** Recharts `<AreaChart>` showing item creation per day over 30 days. Each module stacked, using module colours.

**Daily Digest:** Card with indigo left border. AI generates 3-5 bullets. "Refresh" button re-generates. Shows a loading skeleton while generating.

**Recent activity feed:** Scrollable list, 10 items. Icon per type, title truncated, relative timestamp.

---

## 6. Module Pages (Common Pattern)

All 6 module pages share this layout:

```
┌─────────────────────────────────────────────────────┐
│ [Module Title]           [Filters ▼] [Sort ▼] [+ Add]│
├─────────────────────────────────────────────────────┤
│ [Search within module...]                            │
├─────────────────────────────────────────────────────┤
│ ┌──────────┐ ┌──────────┐ ┌──────────┐             │
│ │  Card    │ │  Card    │ │  Card    │  ...         │
│ └──────────┘ └──────────┘ └──────────┘             │
└─────────────────────────────────────────────────────┘
```

Grid: 3 columns on desktop, 2 on tablet, 1 on mobile.
Inline list view toggle (cards ↔ table rows).

### Add item: Slide-over panel (right side, 480px wide)
Not a page — everything is done in a panel without navigation.
The panel contains the form + AI feedback inline.

---

## 7. Module-Specific UI Details

### 7.1 Notes
- Card: title, 2-line body preview, tags, created date
- Full view: Markdown editor (use `@uiw/react-md-editor` or `TipTap`)
- AI tag badges shown inline below title, with ✓ accept / ✗ reject
- "Related items" section at bottom of note (AI-populated)

### 7.2 Links
- Card: favicon, title, domain badge, AI summary (1 line), tags, status chip (unread/read/archived)
- Clicking title opens URL in new tab
- Status changes: single click on status chip cycles unread → read → archived
- Bulk archive on scroll (mark as read as you scroll past, opt-in setting)

### 7.3 People
- Card: avatar circle (initials), name, company/role, last contact date, tags
- Full view: slide-over with notes (Markdown), contact info, linked items, activity
- Last contact date: shows "3 weeks ago" in amber if > 2 weeks, red if > 1 month (configurable)

### 7.4 Tasks
- **Not a card grid** — this module uses a Kanban board layout
- Columns: Inbox | Next | Doing | Someday | Done
- Each task is a draggable row card (react-beautiful-dnd or @dnd-kit)
- Priority shown as left border colour (red/amber/gray)
- Due date shown in red if overdue
- "Break it down" button → AI generates sub-tasks as checklist items

### 7.5 Reading + Watching
- Shared layout: card with cover image area (url favicon or placeholder), title, author/creator, type badge, status, rating stars
- Status tab pills at top: All | Want | In Progress | Done
- Rating: 5-star click input on card hover

---

## 8. Quick Capture Modal

Triggered by: Ctrl+K, FAB click, or Ctrl+V (when clipboard has URL).

```
┌─────────────────────────────────────────┐
│ ✦ Quick Capture               [ESC]      │
│                                          │
│ ┌──────────────────────────────────────┐ │
│ │ Paste a URL or type an idea...       │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Detected: 🔗 Link                        │
│ AI is processing...                      │
│                                          │
│ [Save to Inbox]  [Save as Note ▼]        │
└─────────────────────────────────────────┘
```

Behaviour:
1. User types or pastes
2. If it's a URL: auto-detect, show "🔗 Link detected"
3. If it contains a name/contact pattern: show "👤 Person detected"
4. If it looks like a task: show "✓ Task detected"
5. AI categorisation runs as a spinner; resolves to final type
6. "Save to Inbox" = save unprocessed; "Save as [type]" = direct save to module

---

## 9. AI Chat Panel

Slide-out from the right edge. Width: 380px. Does not push content.

```
┌─────────────────────────────┐
│ ✦ Ask your brain   [×]      │
├─────────────────────────────┤
│                             │
│   🤖 Hello! Ask me anything │
│   about your second brain.  │
│                             │
│   👤 What did I save about  │
│      typography last month? │
│                             │
│   🤖 You saved 3 links...   │
│      [link card] [link card]│
│                             │
├─────────────────────────────┤
│ [Type a question...]  [Send]│
└─────────────────────────────┘
```

- AI responses stream in (token by token)
- AI can return inline item cards (mini versions) when referencing specific items
- "Clear chat" button in header
- Model name shown as small badge at top (e.g. `llama3.2:3b`)

---

## 10. Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl+K | Open quick capture |
| Ctrl+Shift+F | Open global search |
| Ctrl+/ | Toggle AI chat panel |
| Ctrl+B | Toggle sidebar |
| Esc | Close any modal/panel |
| G then H | Go to Home |
| G then N | Go to Notes |
| G then L | Go to Links |
| G then P | Go to People |
| G then T | Go to Tasks |
| G then R | Go to Reading |
| G then W | Go to Watching |

---

## 11. Skeleton Loading States

Never show a blank page. Every list page loads with:
- 6 skeleton cards (gray pulsing rectangles)
- Stats cards with animated shimmer
- Chart area with loading bar

Use `shadcn/ui` Skeleton component.

---

## 12. Empty States

Each module has a unique empty state:
- Illustration (simple SVG)
- Friendly heading: e.g. "Your brain is empty here"
- Sub-text with hint
- Primary CTA button: "Add your first [note/link/person...]"

---

## 13. Settings Page

Sections:
1. **AI Model** — dropdown of available Ollama models (fetched live), test connection button, status indicator (green/red dot)
2. **AI Prompts** — editable textarea per prompt type, "Reset to default" button
3. **Appearance** — theme toggle (dark/light/system), accent colour picker (6 presets)
4. **Custom Fields** — per module, add/remove extra text fields
5. **Data** — Export all (JSON), Import (JSON), danger zone (clear all data)
6. **About** — version, data location path

---

## 14. shadcn/ui Components to Use

```
Button, Input, Textarea, Badge, Card, Separator
Sheet (slide-over panels)
Dialog (modals)
Select, Switch, Slider
Tabs, ScrollArea
Skeleton
Toast (Sonner)
Tooltip
DropdownMenu
Command (global search palette)
```

Install: `npx shadcn@latest init` then add components as needed.
