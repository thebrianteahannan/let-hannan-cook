CREATE TABLE IF NOT EXISTS home_supplies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  needed INTEGER NOT NULL DEFAULT 0,
  every_months INTEGER,
  last_changed TEXT,
  seeded INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO home_supplies (name, note, every_months, seeded, sort_order) VALUES
  ('Furnace air filter', '', 3, 1, 1),
  ('Refrigerator water filter', '', 6, 1, 2),
  ('Paper towels', '', NULL, 1, 3),
  ('Toilet paper', '', NULL, 1, 4),
  ('Paper plates', '', NULL, 1, 5),
  ('Silverware', '', NULL, 1, 6);
