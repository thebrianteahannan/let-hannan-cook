CREATE TABLE IF NOT EXISTS sauces (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sauce_swipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  sauce_id INTEGER NOT NULL REFERENCES sauces(id),
  direction TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (guest_id, sauce_id)
);

CREATE INDEX IF NOT EXISTS idx_sauce_swipes_sauce ON sauce_swipes (sauce_id);
CREATE INDEX IF NOT EXISTS idx_sauce_swipes_guest ON sauce_swipes (guest_id);
