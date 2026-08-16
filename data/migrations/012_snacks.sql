CREATE TABLE IF NOT EXISTS snacks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS snack_swipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  snack_id INTEGER NOT NULL REFERENCES snacks(id),
  direction TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (guest_id, snack_id)
);

CREATE INDEX IF NOT EXISTS idx_snack_swipes_snack ON snack_swipes (snack_id);
CREATE INDEX IF NOT EXISTS idx_snack_swipes_guest ON snack_swipes (guest_id);
