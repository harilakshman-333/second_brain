import Database from 'better-sqlite3'

export function initSchema(db: Database.Database) {
  db.exec(`
    -- Notes
    CREATE TABLE IF NOT EXISTS notes (
      id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      title       TEXT NOT NULL,
      body        TEXT DEFAULT '',
      source      TEXT,
      tags        TEXT DEFAULT '[]',
      links       TEXT DEFAULT '[]',
      ai_summary  TEXT,
      created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Links / Bookmarks
    CREATE TABLE IF NOT EXISTS links (
      id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      url         TEXT NOT NULL UNIQUE,
      title       TEXT,
      description TEXT,
      ai_summary  TEXT,
      category    TEXT,
      tags        TEXT DEFAULT '[]',
      status      TEXT DEFAULT 'unread',
      favicon_url TEXT,
      domain      TEXT,
      created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
      read_at     INTEGER
    );

    -- People CRM
    CREATE TABLE IF NOT EXISTS people (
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
    CREATE TABLE IF NOT EXISTS tasks (
      id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      title        TEXT NOT NULL,
      description  TEXT DEFAULT '',
      status       TEXT DEFAULT 'inbox',
      priority     INTEGER DEFAULT 2,
      project      TEXT,
      due_date     INTEGER,
      tags         TEXT DEFAULT '[]',
      linked_items TEXT DEFAULT '[]',
      created_at   INTEGER NOT NULL DEFAULT (unixepoch()),
      completed_at INTEGER,
      updated_at   INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Reading List
    CREATE TABLE IF NOT EXISTS reading (
      id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      title       TEXT NOT NULL,
      url         TEXT,
      author      TEXT,
      type        TEXT DEFAULT 'article',
      status      TEXT DEFAULT 'want',
      rating      INTEGER,
      notes       TEXT DEFAULT '',
      tags        TEXT DEFAULT '[]',
      ai_summary  TEXT,
      added_at    INTEGER NOT NULL DEFAULT (unixepoch()),
      finished_at INTEGER
    );

    -- Watch List
    CREATE TABLE IF NOT EXISTS watching (
      id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      title        TEXT NOT NULL,
      url          TEXT,
      creator      TEXT,
      type         TEXT DEFAULT 'video',
      duration_mins INTEGER,
      status       TEXT DEFAULT 'want',
      rating       INTEGER,
      notes        TEXT DEFAULT '',
      tags         TEXT DEFAULT '[]',
      added_at     INTEGER NOT NULL DEFAULT (unixepoch()),
      finished_at  INTEGER
    );

    -- Inbox (quick capture)
    CREATE TABLE IF NOT EXISTS inbox (
      id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      content    TEXT NOT NULL,
      type       TEXT,
      processed  INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Activity log
    CREATE TABLE IF NOT EXISTS activity (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      action     TEXT NOT NULL,
      item_type  TEXT NOT NULL,
      item_id    TEXT NOT NULL,
      item_title TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Relations
    CREATE TABLE IF NOT EXISTS relations (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      from_type  TEXT NOT NULL,
      from_id    TEXT NOT NULL,
      to_type    TEXT NOT NULL,
      to_id      TEXT NOT NULL,
      strength   REAL DEFAULT 1.0,
      source     TEXT DEFAULT 'manual',
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      UNIQUE(from_type, from_id, to_type, to_id)
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_activity_created_at ON activity(created_at);
    CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at);
    CREATE INDEX IF NOT EXISTS idx_links_created_at ON links(created_at);
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_relations_from ON relations(from_type, from_id);
    CREATE INDEX IF NOT EXISTS idx_relations_to ON relations(to_type, to_id);

    -- FTS5 virtual tables
    CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(title, body, tags, content=notes, content_rowid=rowid);
    CREATE VIRTUAL TABLE IF NOT EXISTS links_fts USING fts5(title, description, tags, content=links, content_rowid=rowid);
    CREATE VIRTUAL TABLE IF NOT EXISTS people_fts USING fts5(name, company, role, notes, content=people, content_rowid=rowid);
    CREATE VIRTUAL TABLE IF NOT EXISTS tasks_fts USING fts5(title, description, project, content=tasks, content_rowid=rowid);
    CREATE VIRTUAL TABLE IF NOT EXISTS reading_fts USING fts5(title, author, notes, content=reading, content_rowid=rowid);
    CREATE VIRTUAL TABLE IF NOT EXISTS watching_fts USING fts5(title, creator, notes, content=watching, content_rowid=rowid);
  `)

  // FTS sync triggers for notes
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS notes_ai AFTER INSERT ON notes BEGIN
      INSERT INTO notes_fts(rowid, title, body, tags) VALUES (NEW.rowid, NEW.title, NEW.body, NEW.tags);
    END;
    CREATE TRIGGER IF NOT EXISTS notes_ad AFTER DELETE ON notes BEGIN
      INSERT INTO notes_fts(notes_fts, rowid, title, body, tags) VALUES('delete', OLD.rowid, OLD.title, OLD.body, OLD.tags);
    END;
    CREATE TRIGGER IF NOT EXISTS notes_au AFTER UPDATE ON notes BEGIN
      INSERT INTO notes_fts(notes_fts, rowid, title, body, tags) VALUES('delete', OLD.rowid, OLD.title, OLD.body, OLD.tags);
      INSERT INTO notes_fts(rowid, title, body, tags) VALUES (NEW.rowid, NEW.title, NEW.body, NEW.tags);
    END;
  `)

  // FTS sync triggers for links
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS links_ai AFTER INSERT ON links BEGIN
      INSERT INTO links_fts(rowid, title, description, tags) VALUES (NEW.rowid, NEW.title, NEW.description, NEW.tags);
    END;
    CREATE TRIGGER IF NOT EXISTS links_ad AFTER DELETE ON links BEGIN
      INSERT INTO links_fts(links_fts, rowid, title, description, tags) VALUES('delete', OLD.rowid, OLD.title, OLD.description, OLD.tags);
    END;
    CREATE TRIGGER IF NOT EXISTS links_au AFTER UPDATE ON links BEGIN
      INSERT INTO links_fts(links_fts, rowid, title, description, tags) VALUES('delete', OLD.rowid, OLD.title, OLD.description, OLD.tags);
      INSERT INTO links_fts(rowid, title, description, tags) VALUES (NEW.rowid, NEW.title, NEW.description, NEW.tags);
    END;
  `)

  // FTS sync triggers for people
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS people_ai AFTER INSERT ON people BEGIN
      INSERT INTO people_fts(rowid, name, company, role, notes) VALUES (NEW.rowid, NEW.name, NEW.company, NEW.role, NEW.notes);
    END;
    CREATE TRIGGER IF NOT EXISTS people_ad AFTER DELETE ON people BEGIN
      INSERT INTO people_fts(people_fts, rowid, name, company, role, notes) VALUES('delete', OLD.rowid, OLD.name, OLD.company, OLD.role, OLD.notes);
    END;
    CREATE TRIGGER IF NOT EXISTS people_au AFTER UPDATE ON people BEGIN
      INSERT INTO people_fts(people_fts, rowid, name, company, role, notes) VALUES('delete', OLD.rowid, OLD.name, OLD.company, OLD.role, OLD.notes);
      INSERT INTO people_fts(rowid, name, company, role, notes) VALUES (NEW.rowid, NEW.name, NEW.company, NEW.role, NEW.notes);
    END;
  `)

  // FTS sync triggers for tasks
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS tasks_ai AFTER INSERT ON tasks BEGIN
      INSERT INTO tasks_fts(rowid, title, description, project) VALUES (NEW.rowid, NEW.title, NEW.description, NEW.project);
    END;
    CREATE TRIGGER IF NOT EXISTS tasks_ad AFTER DELETE ON tasks BEGIN
      INSERT INTO tasks_fts(tasks_fts, rowid, title, description, project) VALUES('delete', OLD.rowid, OLD.title, OLD.description, OLD.project);
    END;
    CREATE TRIGGER IF NOT EXISTS tasks_au AFTER UPDATE ON tasks BEGIN
      INSERT INTO tasks_fts(tasks_fts, rowid, title, description, project) VALUES('delete', OLD.rowid, OLD.title, OLD.description, OLD.project);
      INSERT INTO tasks_fts(rowid, title, description, project) VALUES (NEW.rowid, NEW.title, NEW.description, NEW.project);
    END;
  `)

  // FTS sync triggers for reading
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS reading_ai AFTER INSERT ON reading BEGIN
      INSERT INTO reading_fts(rowid, title, author, notes) VALUES (NEW.rowid, NEW.title, NEW.author, NEW.notes);
    END;
    CREATE TRIGGER IF NOT EXISTS reading_ad AFTER DELETE ON reading BEGIN
      INSERT INTO reading_fts(reading_fts, rowid, title, author, notes) VALUES('delete', OLD.rowid, OLD.title, OLD.author, OLD.notes);
    END;
    CREATE TRIGGER IF NOT EXISTS reading_au AFTER UPDATE ON reading BEGIN
      INSERT INTO reading_fts(reading_fts, rowid, title, author, notes) VALUES('delete', OLD.rowid, OLD.title, OLD.author, OLD.notes);
      INSERT INTO reading_fts(rowid, title, author, notes) VALUES (NEW.rowid, NEW.title, NEW.author, NEW.notes);
    END;
  `)

  // FTS sync triggers for watching
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS watching_ai AFTER INSERT ON watching BEGIN
      INSERT INTO watching_fts(rowid, title, creator, notes) VALUES (NEW.rowid, NEW.title, NEW.creator, NEW.notes);
    END;
    CREATE TRIGGER IF NOT EXISTS watching_ad AFTER DELETE ON watching BEGIN
      INSERT INTO watching_fts(watching_fts, rowid, title, creator, notes) VALUES('delete', OLD.rowid, OLD.title, OLD.creator, OLD.notes);
    END;
    CREATE TRIGGER IF NOT EXISTS watching_au AFTER UPDATE ON watching BEGIN
      INSERT INTO watching_fts(watching_fts, rowid, title, creator, notes) VALUES('delete', OLD.rowid, OLD.title, OLD.creator, OLD.notes);
      INSERT INTO watching_fts(rowid, title, creator, notes) VALUES (NEW.rowid, NEW.title, NEW.creator, NEW.notes);
    END;
  `)
}
