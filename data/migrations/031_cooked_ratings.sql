CREATE TABLE IF NOT EXISTS cooked_ratings (
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  stars INTEGER NOT NULL CHECK (stars >= 1 AND stars <= 5),
  created_at TEXT NOT NULL,
  PRIMARY KEY (recipe_id, guest_id)
);

CREATE INDEX IF NOT EXISTS idx_cooked_ratings_recipe ON cooked_ratings (recipe_id);
