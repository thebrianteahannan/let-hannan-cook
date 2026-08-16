UPDATE museum_recipes
SET guest_id = (SELECT id FROM guests WHERE pin != '' ORDER BY is_host DESC, id LIMIT 1)
WHERE guest_id IS NULL OR guest_id = 0;

CREATE TABLE museum_recipes_v2 (
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  rank INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (recipe_id, guest_id)
);

INSERT OR IGNORE INTO museum_recipes_v2 (recipe_id, guest_id, created_at, rank)
SELECT recipe_id, guest_id, created_at, rank FROM museum_recipes WHERE guest_id IS NOT NULL;

DROP TABLE museum_recipes;

ALTER TABLE museum_recipes_v2 RENAME TO museum_recipes;

CREATE INDEX IF NOT EXISTS idx_museum_created ON museum_recipes (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_museum_guest ON museum_recipes (guest_id, created_at DESC);
