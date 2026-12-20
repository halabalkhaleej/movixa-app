-- MOVIXA schema (SQLite dev). Production DDL: db/schema.postgres.sql
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS titles (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('film','series')),
  title TEXT NOT NULL,
  title_original TEXT,
  year INTEGER,
  countries TEXT,
  genres TEXT,
  rating REAL,
  poster TEXT,
  backdrop TEXT,
  synopsis TEXT,
  synopsis_ar TEXT,
  runtime INTEGER,
  provider TEXT,
  license TEXT,
  source_url TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seasons (
  id TEXT PRIMARY KEY,
  title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
  number INTEGER NOT NULL,
  episode_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS episodes (
  id TEXT PRIMARY KEY,
  title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
  season_number INTEGER NOT NULL,
  number INTEGER NOT NULL,
  name TEXT,
  airdate TEXT,
  runtime INTEGER,
  summary TEXT
);

-- Every playable source. A source is never stored before it is verified.
CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
  episode_id TEXT REFERENCES episodes(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('mp4','hls','dash','iframe')),
  url TEXT NOT NULL,
  provider TEXT,
  license_basis TEXT NOT NULL,
  license_note TEXT,
  embed_allowed INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('ok','broken','rejected','pending')),
  -- admin controls
  enabled INTEGER NOT NULL DEFAULT 1,
  role TEXT NOT NULL DEFAULT 'fallback' CHECK (role IN ('primary','fallback')),
  check_status TEXT NOT NULL DEFAULT 'unknown' CHECK (check_status IN ('ok','broken','unknown')),
  rights_evidence TEXT,
  rights_url TEXT,
  disabled_reason TEXT,
  http_status INTEGER,
  content_type TEXT,
  latency_ms INTEGER,
  quality INTEGER,
  rank INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  last_checked_at TEXT,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (title_id, episode_id, url)
);

CREATE TABLE IF NOT EXISTS source_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  checked_at TEXT NOT NULL DEFAULT (datetime('now')),
  ok INTEGER NOT NULL,
  http_status INTEGER,
  latency_ms INTEGER,
  error TEXT
);

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title_id TEXT NOT NULL,
  episode_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  title_id TEXT,
  session_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'view',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sources_title ON sources(title_id, episode_id, rank DESC);
CREATE INDEX IF NOT EXISTS idx_episodes_title ON episodes(title_id, season_number, number);
CREATE INDEX IF NOT EXISTS idx_checks_source ON source_checks(source_id, checked_at DESC);
