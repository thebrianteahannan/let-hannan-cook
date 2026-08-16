CREATE TABLE IF NOT EXISTS pantry_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  created_by INTEGER REFERENCES guests(id),
  source TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pantry_snapshot_items (
  snapshot_id INTEGER NOT NULL REFERENCES pantry_snapshots(id) ON DELETE CASCADE,
  name TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pantry_snapshots_created ON pantry_snapshots (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pantry_snapshot_items ON pantry_snapshot_items (snapshot_id);
