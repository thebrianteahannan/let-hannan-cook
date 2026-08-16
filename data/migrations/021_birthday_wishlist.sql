ALTER TABLE guests ADD COLUMN birthday_mmdd TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS birthday_wishlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('recipe', 'dessert', 'drink', 'snack')),
  item_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (guest_id, kind, item_id)
);

CREATE INDEX IF NOT EXISTS idx_birthday_wishlist_guest ON birthday_wishlist (guest_id, kind);
