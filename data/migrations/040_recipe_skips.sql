CREATE TABLE IF NOT EXISTS recipe_skips (
  recipe_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (recipe_id, name)
);
