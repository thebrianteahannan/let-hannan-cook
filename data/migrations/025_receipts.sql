CREATE TABLE IF NOT EXISTS receipts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store TEXT NOT NULL DEFAULT '',
  bought_at TEXT NOT NULL,
  pantry INTEGER NOT NULL DEFAULT 1,
  prices INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  guest_id INTEGER REFERENCES guests(id),
  source TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS receipt_prices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_id INTEGER NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price REAL NOT NULL,
  quantity REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'item'
);

CREATE INDEX IF NOT EXISTS idx_receipt_prices_name ON receipt_prices (name);
CREATE INDEX IF NOT EXISTS idx_receipts_bought ON receipts (bought_at DESC);
