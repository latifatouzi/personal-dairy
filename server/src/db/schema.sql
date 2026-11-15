-- =====================================================
-- LIFE ARCHIVE : schéma SQLite
-- Dates : texte "AAAA-MM-JJ". Horodatages : texte "AAAA-MM-JJ HH:MM:SS" (UTC).
-- Booléens : 0 ou 1.
-- =====================================================

-- ---------- Utilisateurs ----------
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE COLLATE NOCASE
                CHECK (length(username) BETWEEN 3 AND 20),
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  bio           TEXT NOT NULL DEFAULT '',
  avatar_path   TEXT,
  theme         TEXT NOT NULL DEFAULT 'pink'
                CHECK (theme IN ('pink', 'lavender', 'peach', 'mint')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Entrées du journal ----------
CREATE TABLE IF NOT EXISTS diary_entries (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  title      TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
  content    TEXT NOT NULL DEFAULT '',
  entry_date TEXT NOT NULL
             CHECK (entry_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  mood       TEXT CHECK (mood IS NULL OR mood IN
             ('happy', 'excited', 'loved', 'calm', 'grateful',
              'sad', 'anxious', 'tired', 'angry')),
  category   TEXT NOT NULL,
  is_draft   INTEGER NOT NULL DEFAULT 0 CHECK (is_draft IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_entries_user_date
  ON diary_entries (user_id, entry_date DESC);

-- ---------- Humeur du jour (Mood Tracker) ----------
CREATE TABLE IF NOT EXISTS moods (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  mood_date  TEXT NOT NULL
             CHECK (mood_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  mood       TEXT NOT NULL CHECK (mood IN
             ('happy', 'excited', 'loved', 'calm', 'grateful',
              'sad', 'anxious', 'tired', 'angry')),
  note       TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 140),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  UNIQUE (user_id, mood_date)
);

-- ---------- Tags ----------
CREATE TABLE IF NOT EXISTS tags (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name    TEXT NOT NULL COLLATE NOCASE CHECK (length(name) BETWEEN 1 AND 30),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  UNIQUE (user_id, name)
);

-- ---------- Liaison entrées <-> tags (relation plusieurs-à-plusieurs) ----------
CREATE TABLE IF NOT EXISTS entry_tags (
  entry_id INTEGER NOT NULL,
  tag_id   INTEGER NOT NULL,
  PRIMARY KEY (entry_id, tag_id),
  FOREIGN KEY (entry_id) REFERENCES diary_entries (id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id)   REFERENCES tags (id)          ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_entry_tags_tag ON entry_tags (tag_id);

-- ---------- Albums de souvenirs ----------
CREATE TABLE IF NOT EXISTS memory_albums (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  name       TEXT NOT NULL COLLATE NOCASE CHECK (length(name) BETWEEN 1 AND 30),
  emoji      TEXT NOT NULL DEFAULT '🌷',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  UNIQUE (user_id, name)
);

-- ---------- Souvenirs (Memory Box) ----------
CREATE TABLE IF NOT EXISTS memories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL,
  album_id    INTEGER,
  caption     TEXT NOT NULL DEFAULT '' CHECK (length(caption) <= 60),
  memory_date TEXT NOT NULL
              CHECK (memory_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  image_path  TEXT NOT NULL,
  tags        TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags)),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id)  REFERENCES users (id)         ON DELETE CASCADE,
  FOREIGN KEY (album_id) REFERENCES memory_albums (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_memories_user_date
  ON memories (user_id, memory_date DESC);
CREATE INDEX IF NOT EXISTS idx_memories_album ON memories (album_id);

-- ---------- Lettres à ma future moi ----------
CREATE TABLE IF NOT EXISTS future_letters (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  title      TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 60),
  body       TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 5000),
  written_on TEXT NOT NULL
             CHECK (written_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  open_on    TEXT NOT NULL
             CHECK (open_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  opened_at  TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CHECK (open_on >= written_on)
);

CREATE INDEX IF NOT EXISTS idx_letters_user_open
  ON future_letters (user_id, open_on);