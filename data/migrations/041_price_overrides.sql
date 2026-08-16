CREATE TABLE IF NOT EXISTS price_overrides (
  name TEXT PRIMARY KEY,
  price REAL NOT NULL,
  created_at TEXT NOT NULL
);
