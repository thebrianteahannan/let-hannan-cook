ALTER TABLE guests ADD COLUMN eating_on INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS guest_allergies (
  guest_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  PRIMARY KEY (guest_id, name)
);
