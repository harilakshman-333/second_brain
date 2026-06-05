# TypeScript Types Reference
## File: types/index.ts
## Copy this directly into your project

```typescript
// ─── Base ────────────────────────────────────────────────────────────────────

export type ItemType = 'notes' | 'links' | 'people' | 'tasks' | 'reading' | 'watching' | 'inbox'

export type ActivityAction = 'created' | 'updated' | 'deleted' | 'completed'

export interface ActivityItem {
  id: number
  action: ActivityAction
  item_type: ItemType
  item_id: string
  item_title: string
  created_at: number
}

export interface Relation {
  id: number
  from_type: ItemType
  from_id: string
  to_type: ItemType
  to_id: string
  strength: number
  source: 'manual' | 'ai'
  created_at: number
}

// ─── Notes ───────────────────────────────────────────────────────────────────

export interface Note {
  id: string
  title: string
  body: string
  source?: string
  tags: string[]       // stored as JSON string in DB, parsed on read
  links: LinkedItem[]  // stored as JSON string in DB, parsed on read
  ai_summary?: string
  created_at: number
  updated_at: number
}

export interface NoteCreate {
  title: string
  body?: string
  source?: string
  tags?: string[]
}

export interface NoteUpdate extends Partial<NoteCreate> {
  ai_summary?: string
  links?: LinkedItem[]
}

// ─── Links ───────────────────────────────────────────────────────────────────

export type LinkStatus = 'unread' | 'read' | 'archived'

export interface Link {
  id: string
  url: string
  title?: string
  description?: string
  ai_summary?: string
  category?: string
  tags: string[]
  status: LinkStatus
  favicon_url?: string
  domain?: string
  created_at: number
  read_at?: number
}

export interface LinkCreate {
  url: string
  title?: string
  description?: string
  tags?: string[]
}

export interface LinkUpdate extends Partial<LinkCreate> {
  status?: LinkStatus
  ai_summary?: string
  category?: string
  favicon_url?: string
  domain?: string
  read_at?: number
}

// ─── People ──────────────────────────────────────────────────────────────────

export interface Person {
  id: string
  name: string
  photo_url?: string
  email?: string
  company?: string
  role?: string
  how_we_met?: string
  notes: string
  tags: string[]
  last_contact_at?: number
  created_at: number
  updated_at: number
}

export interface PersonCreate {
  name: string
  photo_url?: string
  email?: string
  company?: string
  role?: string
  how_we_met?: string
  notes?: string
  tags?: string[]
  last_contact_at?: number
}

export type PersonUpdate = Partial<PersonCreate>

// ─── Tasks ───────────────────────────────────────────────────────────────────

export type TaskStatus = 'inbox' | 'next' | 'doing' | 'done' | 'someday'
export type TaskPriority = 1 | 2 | 3 // 1=high, 2=medium, 3=low

export interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  project?: string
  due_date?: number
  tags: string[]
  linked_items: LinkedItem[]
  created_at: number
  completed_at?: number
  updated_at: number
}

export interface TaskCreate {
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  project?: string
  due_date?: number
  tags?: string[]
}

export interface TaskUpdate extends Partial<TaskCreate> {
  linked_items?: LinkedItem[]
  completed_at?: number
}

// ─── Reading ──────────────────────────────────────────────────────────────────

export type ReadingType = 'book' | 'article' | 'paper' | 'newsletter'
export type MediaStatus = 'want' | 'reading' | 'done'

export interface ReadingItem {
  id: string
  title: string
  url?: string
  author?: string
  type: ReadingType
  status: MediaStatus
  rating?: number  // 1-5
  notes: string
  tags: string[]
  ai_summary?: string
  added_at: number
  finished_at?: number
}

export interface ReadingCreate {
  title: string
  url?: string
  author?: string
  type?: ReadingType
  status?: MediaStatus
  tags?: string[]
}

export type ReadingUpdate = Partial<ReadingCreate> & {
  rating?: number
  notes?: string
  ai_summary?: string
  finished_at?: number
}

// ─── Watching ────────────────────────────────────────────────────────────────

export type WatchingType = 'video' | 'course' | 'documentary' | 'show'

export interface WatchingItem {
  id: string
  title: string
  url?: string
  creator?: string
  type: WatchingType
  duration_mins?: number
  status: MediaStatus
  rating?: number
  notes: string
  tags: string[]
  added_at: number
  finished_at?: number
}

export interface WatchingCreate {
  title: string
  url?: string
  creator?: string
  type?: WatchingType
  duration_mins?: number
  status?: MediaStatus
  tags?: string[]
}

export type WatchingUpdate = Partial<WatchingCreate> & {
  rating?: number
  notes?: string
  finished_at?: number
}

// ─── Inbox ───────────────────────────────────────────────────────────────────

export interface InboxItem {
  id: string
  content: string
  type?: ItemType
  processed: boolean
  created_at: number
}

// ─── Shared ───────────────────────────────────────────────────────────────────

export interface LinkedItem {
  type: ItemType
  id: string
  title?: string
}

// ─── AI ───────────────────────────────────────────────────────────────────────

export type AiTask = 
  | 'autoTag' 
  | 'summariseUrl' 
  | 'categorise' 
  | 'dailyDigest' 
  | 'relatedItems'
  | 'breakDownTask'

export interface AiRequest {
  task: AiTask
  content: string
  model?: string
  extra?: Record<string, unknown>
}

export interface AiResponse {
  result: string | string[] | null
  error?: string
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface ModuleCount {
  module: ItemType
  total: number
  added_this_week: number
}

export interface DashboardData {
  counts: ModuleCount[]
  recent_activity: ActivityItem[]
  chart_data: ChartDataPoint[]  // last 30 days
  ollama_online: boolean
}

export interface ChartDataPoint {
  date: string  // YYYY-MM-DD
  notes: number
  links: number
  people: number
  tasks: number
  reading: number
  watching: number
}

// ─── Graph ───────────────────────────────────────────────────────────────────

export interface GraphNode {
  id: string
  type: ItemType
  title: string
  tags: string[]
}

export interface GraphEdge {
  source: string  // node id
  target: string  // node id
  strength: number
  source_type: 'manual' | 'ai'
}

export interface GraphData {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export interface AppSettings {
  ollamaModel: string
  ollamaBaseUrl: string
  theme: 'dark' | 'light' | 'system'
  accentColour: string
  prompts: {
    autoTag: string
    summariseUrl: string
    categorise: string
    dailyDigest: string
    chatSystem: string
    relatedItems: string
    breakDownTask: string
  }
  customFields: {
    notes: CustomField[]
    links: CustomField[]
    people: CustomField[]
    tasks: CustomField[]
    reading: CustomField[]
    watching: CustomField[]
  }
}

export interface CustomField {
  id: string
  label: string
  type: 'text' | 'number' | 'date' | 'url'
}

// ─── Search ───────────────────────────────────────────────────────────────────

export interface SearchResult {
  id: string
  type: ItemType
  title: string
  excerpt: string
  tags: string[]
}

export interface SearchResults {
  notes: SearchResult[]
  links: SearchResult[]
  people: SearchResult[]
  tasks: SearchResult[]
  reading: SearchResult[]
  watching: SearchResult[]
  total: number
}
```
