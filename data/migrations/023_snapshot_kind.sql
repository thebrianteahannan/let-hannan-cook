ALTER TABLE pantry_snapshots ADD COLUMN kind TEXT NOT NULL DEFAULT 'food';

CREATE INDEX IF NOT EXISTS idx_pantry_snapshots_kind ON pantry_snapshots (kind, created_at DESC);
