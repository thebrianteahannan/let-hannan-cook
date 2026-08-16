CREATE TABLE IF NOT EXISTS guests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  display_name TEXT NOT NULL UNIQUE,
  is_host INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  instructions TEXT NOT NULL,
  image_path TEXT NOT NULL DEFAULT '',
  cook_time_min INTEGER NOT NULL,
  servings INTEGER NOT NULL,
  cuisine TEXT NOT NULL,
  protein TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  aisle TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recipe_ingredients (
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id),
  quantity REAL NOT NULL,
  unit TEXT NOT NULL,
  optional INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (recipe_id, ingredient_id)
);

CREATE TABLE IF NOT EXISTS weeks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  starts_on TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'locked', 'archived'))
);

CREATE TABLE IF NOT EXISTS swipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  recipe_id INTEGER NOT NULL REFERENCES recipes(id),
  week_id INTEGER NOT NULL REFERENCES weeks(id),
  direction TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (guest_id, recipe_id, week_id)
);

CREATE TABLE IF NOT EXISTS weekly_picks (
  week_id INTEGER NOT NULL REFERENCES weeks(id),
  recipe_id INTEGER NOT NULL REFERENCES recipes(id),
  rank INTEGER NOT NULL,
  score REAL NOT NULL,
  reason TEXT NOT NULL,
  PRIMARY KEY (week_id, recipe_id)
);

CREATE INDEX IF NOT EXISTS idx_swipes_week_recipe ON swipes (week_id, recipe_id);
CREATE INDEX IF NOT EXISTS idx_swipes_week_guest ON swipes (week_id, guest_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_ing ON recipe_ingredients (ingredient_id);
