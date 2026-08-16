ALTER TABLE recipes ADD COLUMN dish_kind TEXT NOT NULL DEFAULT 'meal';

CREATE INDEX IF NOT EXISTS idx_recipes_dish_kind ON recipes (dish_kind, active);
