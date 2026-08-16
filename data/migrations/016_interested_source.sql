ALTER TABLE pantry_interested ADD COLUMN source TEXT NOT NULL DEFAULT 'recipes';
UPDATE pantry_interested SET source = 'pantry' WHERE snapshot_id IS NOT NULL;
UPDATE pantry_interested SET source = 'museum' WHERE snapshot_id IS NULL;
