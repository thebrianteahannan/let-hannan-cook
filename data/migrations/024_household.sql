ALTER TABLE guests ADD COLUMN kitchen_on INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS house_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO house_settings (key, value) VALUES ('collective', '1');

ALTER TABLE pantry_snapshots ADD COLUMN owner_id INTEGER REFERENCES guests(id);

UPDATE pantry_snapshots SET owner_id = created_by WHERE owner_id IS NULL AND created_by IS NOT NULL;

ALTER TABLE shopping_extras ADD COLUMN added_by INTEGER REFERENCES guests(id);
