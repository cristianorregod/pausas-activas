INSERT INTO messages (id, title, content, exercises, is_active)
VALUES
  (
    '22222222-2222-2222-2222-222222222221',
    'Tu cuerpo también está en la reunión',
    'Sé que estás enfocado en el trabajo, pero tu espalda acaba de pedir la palabra. Levantate un minuto, respiramos y volvemos con más energía.',
    '["Rotación de hombros", "Estiramiento de cuello", "Extensión de espalda de pie"]'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'Confirmá que no sos un robot',
    'Si llevás mucho tiempo sin moverte, tu silla ya piensa que sos parte del mobiliario. Hacé esta pausa rápida y recuperá movilidad.',
    '["Círculos de muñecas", "Giro espinal sentado", "Elevación de talones"]'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222223',
    'Un minuto para recargar',
    'La productividad no es aguantar quieto hasta romperte. Parar un momento también es trabajar mejor.',
    '["Respiración profunda", "Contracción de omóplatos", "Estiramiento de cuádriceps de pie"]'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222224',
    'Tu espalda te va a agradecer',
    'Antes de que tu espalda mande una queja formal, regalale unos segundos de movimiento. Es una inversión chiquita con retorno gigante.',
    '["Estiramiento gato-vaca", "Apertura de pecho", "Círculos de cadera"]'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222225',
    'Refrescá la cabeza',
    'Cuando el cerebro se satura, el cuerpo puede ayudar. Levantate, movete un poco y volvé con la pantalla menos pesada.',
    '["Rotaciones de cuello", "Flexión hacia adelante", "Círculos de tobillos"]'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222226',
    'Mantené el cuerpo online',
    'Tu conexión a internet está activa, pero revisemos la conexión con tu cuerpo. Tres movimientos y seguimos.',
    '["Círculos de brazos", "Inclinaciones laterales", "Contracción de glúteos"]'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222227',
    'Ganá esta mini batalla',
    'No hace falta una rutina perfecta. Una pausa corta, hecha a tiempo, ya es una victoria para tu salud.',
    '["Marcha en el lugar", "Estiramiento de hombros", "Estiramiento de isquiotibiales de pie"]'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222228',
    'Desbloqueá el cuerpo',
    'Si el código, el Excel o la reunión están trabados, capaz tu cuerpo también. Movete un poco y destrabamos ambos.',
    '["Rotaciones de torso", "Estiramiento de flexores de muñeca", "Elevación de talones"]'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222229',
    'Tu silla puede esperarte',
    'Tranquilo, nadie te va a robar la silla. Levantate un minuto, hacé estos ejercicios y volvé con más foco.',
    '["Estiramiento hacia arriba", "Estiramiento lateral de cuello", "Sentadillas cortas"]'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222230',
    'Primero vos, después la tarea',
    'El trabajo importa, claro. Pero tu salud sostiene todo lo demás. Hacé esta pausa breve y seguí con mejor energía.',
    '["Respiración cuadrada", "Elevación de hombros", "Estiramiento de flexor de cadera de pie"]'::jsonb,
    TRUE
  )
ON CONFLICT (id) DO UPDATE
SET title = EXCLUDED.title,
    content = EXCLUDED.content,
    exercises = EXCLUDED.exercises,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();
