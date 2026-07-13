ALTER TABLE users
  ADD COLUMN username TEXT,
  ADD COLUMN password_hash TEXT;

CREATE UNIQUE INDEX users_username_unique_idx
  ON users (LOWER(username))
  WHERE username IS NOT NULL;

ALTER TABLE schedules
  ADD COLUMN created_by UUID NULL REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE auth_sessions
  ALTER COLUMN device_id DROP NOT NULL,
  ADD COLUMN session_type TEXT NOT NULL DEFAULT 'desktop',
  ADD CONSTRAINT auth_sessions_session_type_check CHECK (session_type IN ('desktop', 'web-admin'));

CREATE INDEX auth_sessions_session_type_idx ON auth_sessions (session_type);
