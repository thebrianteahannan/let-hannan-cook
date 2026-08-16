CREATE TABLE IF NOT EXISTS house_suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('youtube', 'cook', 'instagram', 'recipe')),
  name TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  image_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'added', 'skipped')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_house_suggestions_open ON house_suggestions (status, kind, id DESC);
