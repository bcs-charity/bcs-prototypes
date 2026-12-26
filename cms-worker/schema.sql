CREATE TABLE IF NOT EXISTS documents (
  kind TEXT NOT NULL, id TEXT NOT NULL,
  draft_json TEXT NOT NULL, published_json TEXT NOT NULL, locked_json TEXT,
  draft_rev INTEGER NOT NULL DEFAULT 1, published_rev INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL, updated_by TEXT NOT NULL DEFAULT 'seed',
  PRIMARY KEY (kind, id)
);
CREATE TABLE IF NOT EXISTS revisions (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, doc_id TEXT NOT NULL, rev INTEGER NOT NULL,
  json TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, created_at TEXT NOT NULL,
  UNIQUE (kind, doc_id, rev)
);
CREATE TABLE IF NOT EXISTS audit (
  id TEXT PRIMARY KEY, at TEXT NOT NULL, actor TEXT NOT NULL,
  action TEXT NOT NULL, target TEXT NOT NULL, detail TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, r2_key TEXT NOT NULL, content_type TEXT NOT NULL,
  alt TEXT NOT NULL, focal_x REAL NOT NULL DEFAULT 50, focal_y REAL NOT NULL DEFAULT 50,
  crop TEXT NOT NULL DEFAULT '4:3', added_at TEXT NOT NULL, added_by TEXT NOT NULL, deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_revisions_doc ON revisions(kind, doc_id, rev DESC);
CREATE INDEX IF NOT EXISTS idx_audit_at ON audit(at DESC);
