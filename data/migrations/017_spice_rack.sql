CREATE TABLE IF NOT EXISTS spice_rack (
  name TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
