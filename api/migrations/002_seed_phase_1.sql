INSERT INTO schedules (id, label, duration_seconds, is_active)
VALUES ('11111111-1111-1111-1111-111111111111', 'Agenda estándar', 30, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO schedule_times (schedule_id, daily_time)
VALUES
  ('11111111-1111-1111-1111-111111111111', '10:00'),
  ('11111111-1111-1111-1111-111111111111', '12:00'),
  ('11111111-1111-1111-1111-111111111111', '15:00')
ON CONFLICT (schedule_id, daily_time) DO NOTHING;

INSERT INTO messages (id, title, content, exercises, is_active)
VALUES
  ('22222222-2222-2222-2222-222222222221', 'Cuello y hombros', 'Es momento de estirar el cuello y los hombros.', '["Rotación suave de hombros", "Inclinación lateral de cuello"]'::jsonb, TRUE),
  ('22222222-2222-2222-2222-222222222222', 'Caminata corta', 'Levantate y caminá unos minutos para activar el cuerpo.', '["Levantarse lentamente", "Caminar por el espacio de trabajo"]'::jsonb, TRUE)
ON CONFLICT (id) DO NOTHING;
