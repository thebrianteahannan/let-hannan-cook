CREATE TABLE IF NOT EXISTS pantry_interested_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  snapshot_id INTEGER REFERENCES pantry_snapshots(id) ON DELETE SET NULL,
  guest_id INTEGER REFERENCES guests(id) ON DELETE SET NULL,
  missing TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO pantry_interested_new (recipe_id, guest_id, created_at)
SELECT recipe_id, guest_id, created_at FROM pantry_interested;

DROP TABLE pantry_interested;
ALTER TABLE pantry_interested_new RENAME TO pantry_interested;

CREATE UNIQUE INDEX IF NOT EXISTS idx_interested_snap ON pantry_interested (recipe_id, snapshot_id) WHERE snapshot_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_interested_nosnap ON pantry_interested (recipe_id) WHERE snapshot_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_pantry_interested_created ON pantry_interested (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pantry_interested_snapshot ON pantry_interested (snapshot_id);
