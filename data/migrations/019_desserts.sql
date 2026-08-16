CREATE TABLE IF NOT EXISTS desserts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS dessert_swipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  dessert_id INTEGER NOT NULL REFERENCES desserts(id),
  direction TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (guest_id, dessert_id)
);

CREATE INDEX IF NOT EXISTS idx_dessert_swipes_dessert ON dessert_swipes (dessert_id);
CREATE INDEX IF NOT EXISTS idx_dessert_swipes_guest ON dessert_swipes (guest_id);
