PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS diagrams (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  current_version_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (current_version_id) REFERENCES diagram_versions(id)
);

CREATE INDEX IF NOT EXISTS idx_diagrams_user_updated
  ON diagrams(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS diagram_versions (
  id TEXT PRIMARY KEY,
  diagram_id TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  xml TEXT NOT NULL,
  svg_preview_path TEXT,
  png_preview_path TEXT,
  save_reason TEXT NOT NULL CHECK(save_reason IN ('manual', 'restore', 'import', 'initial')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (diagram_id) REFERENCES diagrams(id) ON DELETE CASCADE,
  UNIQUE(diagram_id, version_number)
);

CREATE TABLE IF NOT EXISTS diagram_autosaves (
  id TEXT PRIMARY KEY,
  diagram_id TEXT NOT NULL UNIQUE,
  xml TEXT NOT NULL,
  client_session_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (diagram_id) REFERENCES diagrams(id) ON DELETE CASCADE
);
