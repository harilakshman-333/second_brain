# Second Brain — Personal Knowledge OS 🧠

Second Brain is a self-hosted, local-first Personal Knowledge Management (PKM) operating system. It features a performant Next.js frontend, a local SQLite database with instantaneous Full-Text Search (FTS5), and a local AI integration powered by Ollama to automatically process, tag, and converse with your data.

## 🏗️ Architecture

The system is designed with a **local-first, AI-native** architecture:

1. **Frontend (UI)**: Built with **Next.js 14 (App Router)**, React, and Vanilla CSS/TailwindCSS for a premium, responsive dark-mode interface. Features include D3.js-powered knowledge graphs and `@dnd-kit` Kanban boards.
2. **Backend (API)**: Next.js API routes provide a fully functional REST API for 6 core modules (Notes, Links, People, Tasks, Reading, Watching) and global aggregation features.
3. **Database**: Powered by local **SQLite** (`better-sqlite3`). It utilizes Write-Ahead Logging (WAL) for highly concurrent read/writes, and FTS5 virtual tables with automated sync triggers for lightning-fast, global full-text search.
4. **AI Layer**: Integrates entirely with local Large Language Models via **Ollama** (recommended: `llama3.1:8b`). AI performs background auto-tagging, URL summarization, and powers a Retrieval-Augmented Generation (RAG) streaming chat interface.

## 📂 Project Structure

```text
~/second-brain/
├── app/                        # Next.js Application Root
│   ├── app/                    # Next.js App Router (Pages & API Routes)
│   │   ├── api/                # REST endpoints (CRUD, AI, Dashboard, Graph)
│   │   └── ...                 # Route pages (notes, tasks, chat, etc.)
│   ├── components/             # Reusable React components
│   │   ├── ai/                 # AI Chat components
│   │   ├── layout/             # Sidebar, TopBar, QuickCapture
│   │   └── shared/             # Search modals, UI elements
│   ├── lib/                    # Core business logic & services
│   │   ├── ai/                 # Ollama client, RAG builder, prompt templates
│   │   ├── db/                 # SQLite schema, migrations, CRUD queries
│   │   └── settings.ts         # JSON file configuration manager
│   └── types/                  # Global TypeScript definitions
├── data/                       # Local Storage (created dynamically)
│   └── brain.db                # SQLite database and FTS indexes
└── config/                     # Configuration (created dynamically)
    └── settings.json           # User preferences and app settings
```

## 🚀 Quick Start

### 1. Start Ollama (AI Services)
Before starting the app, ensure your local Ollama instance is running.
If installed as a system service:
```bash
sudo systemctl start ollama
```
If running manually:
```bash
ollama serve
```
*(Make sure you have pulled a model like `llama3.1:8b` via `ollama pull llama3.1:8b`)*

### 2. Start the Second Brain App
Navigate to the `app` directory and start the Next.js development server:
```bash
cd ~/projects/second_brain/app
npm run dev
```

### 3. Open the App
Navigate to [http://localhost:3000](http://localhost:3000) in your web browser.

## 🛑 Quick Stop

### Stop the App
Go to the terminal where `npm run dev` is running and press:
**`Ctrl + C`**

*(If running in the background, you can kill the port: `kill -9 $(lsof -t -i:3000)`)*

### Stop Ollama
If running as a system service:
```bash
sudo systemctl stop ollama
```
If started manually:
```bash
pkill ollama
```
