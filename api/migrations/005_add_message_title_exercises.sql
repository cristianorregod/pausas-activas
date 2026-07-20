ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS exercises JSONB;

UPDATE messages
SET
  title = COALESCE(title, content),
  exercises = COALESCE(exercises, '[]'::jsonb)
WHERE title IS NULL OR exercises IS NULL;

ALTER TABLE messages
  ALTER COLUMN title SET NOT NULL,
  ALTER COLUMN exercises SET DEFAULT '[]'::jsonb,
  ALTER COLUMN exercises SET NOT NULL;
