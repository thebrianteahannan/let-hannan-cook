CREATE TABLE IF NOT EXISTS pantry_snapshot_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  snapshot_id INTEGER NOT NULL REFERENCES pantry_snapshots(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pantry_snapshot_photos ON pantry_snapshot_photos (snapshot_id);
