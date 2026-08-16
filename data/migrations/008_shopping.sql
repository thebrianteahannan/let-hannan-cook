CREATE TABLE IF NOT EXISTS shopping_extras (
  name TEXT PRIMARY KEY,
  aisle TEXT NOT NULL DEFAULT 'other',
  quantity REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'item',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shopping_checked (
  name TEXT PRIMARY KEY,
  checked_at TEXT NOT NULL
);
