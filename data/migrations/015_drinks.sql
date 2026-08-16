CREATE TABLE IF NOT EXISTS drinks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS drink_swipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  drink_id INTEGER NOT NULL REFERENCES drinks(id),
  direction TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (guest_id, drink_id)
);

CREATE INDEX IF NOT EXISTS idx_drink_swipes_drink ON drink_swipes (drink_id);
CREATE INDEX IF NOT EXISTS idx_drink_swipes_guest ON drink_swipes (guest_id);
