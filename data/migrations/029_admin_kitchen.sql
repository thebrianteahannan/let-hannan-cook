UPDATE pantry_snapshots
SET owner_id = (SELECT id FROM guests WHERE is_host = 1 ORDER BY id LIMIT 1)
WHERE owner_id IS NULL
  AND EXISTS (SELECT 1 FROM guests WHERE is_host = 1);
