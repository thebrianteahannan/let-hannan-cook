ALTER TABLE recipes ADD COLUMN parent_id INTEGER;
ALTER TABLE recipes ADD COLUMN variant_note TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_recipes_parent ON recipes (parent_id);

ALTER TABLE museum_recipes ADD COLUMN cooked_on TEXT;

UPDATE museum_recipes
SET cooked_on = substr(created_at, 1, 10)
WHERE cooked_on IS NULL OR cooked_on = '';
