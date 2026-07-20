CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'user',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (role IN ('user', 'admin'))
);

CREATE TABLE devices (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  machine_name TEXT NOT NULL,
  app_version TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  last_seen TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, machine_name)
);

CREATE TABLE schedules (
  id UUID PRIMARY KEY,
  label TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (duration_seconds BETWEEN 5 AND 300)
);

CREATE UNIQUE INDEX one_active_schedule ON schedules ((is_active)) WHERE is_active = TRUE;

CREATE TABLE schedule_times (
  schedule_id UUID NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  daily_time TEXT NOT NULL,
  PRIMARY KEY (schedule_id, daily_time)
);

CREATE INDEX schedule_times_schedule_id_idx ON schedule_times (schedule_id);

CREATE TABLE messages (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE auth_sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  refresh_expires_at TIMESTAMPTZ NOT NULL,
  last_used_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX auth_sessions_user_id_idx ON auth_sessions (user_id);
CREATE INDEX auth_sessions_device_id_idx ON auth_sessions (device_id);
CREATE INDEX auth_sessions_refresh_expires_at_idx ON auth_sessions (refresh_expires_at);

CREATE TABLE reminder_logs (
  id UUID PRIMARY KEY,
  device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  message_id UUID NULL REFERENCES messages(id) ON DELETE SET NULL,
  shown_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX reminder_logs_device_id_idx ON reminder_logs (device_id);
CREATE INDEX reminder_logs_shown_at_idx ON reminder_logs (shown_at);
