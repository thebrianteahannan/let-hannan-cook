CREATE TABLE IF NOT EXISTS recipe_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  image_url TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS category_swipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  category_id INTEGER NOT NULL REFERENCES recipe_categories(id),
  direction TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (guest_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_category_swipes_category ON category_swipes (category_id);
CREATE INDEX IF NOT EXISTS idx_category_swipes_guest ON category_swipes (guest_id);
