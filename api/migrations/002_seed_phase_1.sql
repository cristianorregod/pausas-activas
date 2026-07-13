INSERT INTO schedules (id, label, duration_seconds, is_active)
VALUES ('11111111-1111-1111-1111-111111111111', 'Standard schedule', 30, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO schedule_times (schedule_id, daily_time)
VALUES
  ('11111111-1111-1111-1111-111111111111', '10:00'),
  ('11111111-1111-1111-1111-111111111111', '12:00'),
  ('11111111-1111-1111-1111-111111111111', '15:00')
ON CONFLICT (schedule_id, daily_time) DO NOTHING;

INSERT INTO messages (id, content, is_active)
VALUES
  ('22222222-2222-2222-2222-222222222221', 'Time to stretch your neck and shoulders.', TRUE),
  ('22222222-2222-2222-2222-222222222222', 'Stand up and walk for a few minutes.', TRUE)
ON CONFLICT (id) DO NOTHING;
