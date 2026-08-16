CREATE TABLE IF NOT EXISTS mode_swipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  recipe_id INTEGER NOT NULL REFERENCES recipes(id),
  week_id INTEGER NOT NULL REFERENCES weeks(id),
  mode TEXT NOT NULL CHECK (mode IN ('available', 'cooking', 'cooked')),
  direction TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (guest_id, recipe_id, week_id, mode)
);

CREATE INDEX IF NOT EXISTS idx_mode_swipes_week ON mode_swipes (week_id, mode);
CREATE INDEX IF NOT EXISTS idx_mode_swipes_guest ON mode_swipes (guest_id, week_id, mode);

INSERT OR IGNORE INTO house_settings (key, value) VALUES ('vote_mode', 'all');
