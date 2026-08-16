CREATE TABLE IF NOT EXISTS food_swipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id),
  direction TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (guest_id, ingredient_id)
);

CREATE INDEX IF NOT EXISTS idx_food_swipes_ingredient ON food_swipes (ingredient_id);
CREATE INDEX IF NOT EXISTS idx_food_swipes_guest ON food_swipes (guest_id);
