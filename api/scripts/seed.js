const { createAppPool } = require('../src/db/pool');
const { hashPassword } = require('../src/lib/passwords');

const IDS = {
  activeSchedule: '11111111-1111-1111-1111-111111111111',
  draftSchedule: '11111111-1111-1111-1111-111111111112',
  messageNeck: '22222222-2222-2222-2222-222222222221',
  messageWalk: '22222222-2222-2222-2222-222222222222',
  messageWater: '22222222-2222-2222-2222-222222222223',
  adminUser: '33333333-3333-3333-3333-333333333331',
  desktopUser: '33333333-3333-3333-3333-333333333332',
  activeDevice: '44444444-4444-4444-4444-444444444441',
  inactiveDevice: '44444444-4444-4444-4444-444444444442',
  reminderLogOne: '55555555-5555-5555-5555-555555555551',
  reminderLogTwo: '55555555-5555-5555-5555-555555555552'
};

async function main() {
  const db = createAppPool();
  try {
    const adminPasswordHash = await hashPassword('dev-admin-1234');

    await db.query(
      `INSERT INTO users (id, username, email, password_hash, role, is_active)
       VALUES
         ($1, $2, $3, $4, 'admin', TRUE),
         ($5, $6, $7, NULL, 'user', TRUE)
       ON CONFLICT (id) DO UPDATE
       SET username = EXCLUDED.username,
           email = EXCLUDED.email,
           password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role,
           is_active = EXCLUDED.is_active`,
      [
        IDS.adminUser,
        'dev-admin',
        'dev-admin@local.test',
        adminPasswordHash,
        IDS.desktopUser,
        'desktop-user',
        'desktop-user@local.test'
      ]
    );

    await db.query(
      `INSERT INTO schedules (id, label, duration_seconds, is_active, created_by)
       VALUES
         ($1, $2, $3, TRUE, $4),
         ($5, $6, $7, FALSE, $4)
        ON CONFLICT (id) DO UPDATE
        SET label = EXCLUDED.label,
            duration_seconds = EXCLUDED.duration_seconds,
            is_active = EXCLUDED.is_active,
            created_by = EXCLUDED.created_by,
            updated_at = NOW()`,
      [
        IDS.activeSchedule,
        'Agenda estándar',
        30,
        IDS.adminUser,
        IDS.draftSchedule,
        'Agenda de foco',
        45
      ]
    );

    await db.query('DELETE FROM schedule_times WHERE schedule_id IN ($1, $2)', [IDS.activeSchedule, IDS.draftSchedule]);

    await db.query(
      `INSERT INTO schedule_times (schedule_id, daily_time)
       VALUES
         ($1, $2),
         ($1, $3),
         ($1, $4),
         ($5, $6),
         ($5, $7),
         ($5, $8)`,
      [
        IDS.activeSchedule,
        '10:00',
        '12:00',
        '15:00',
        IDS.draftSchedule,
        '09:30',
        '13:00',
        '16:30'
      ]
    );

    await db.query(
      `INSERT INTO messages (id, title, content, exercises, is_active)
       VALUES
          ($1, $2, $3, $4, TRUE),
          ($5, $6, $7, $8, TRUE),
          ($9, $10, $11, $12, FALSE)
        ON CONFLICT (id) DO UPDATE
        SET title = EXCLUDED.title,
            content = EXCLUDED.content,
            exercises = EXCLUDED.exercises,
            is_active = EXCLUDED.is_active,
            updated_at = NOW()`,
      [
        IDS.messageNeck,
        'Cuello y hombros',
        'Es momento de estirar el cuello y los hombros.',
        JSON.stringify(['Rotación suave de hombros', 'Inclinación lateral de cuello']),
        IDS.messageWalk,
        'Caminata corta',
        'Levantate y caminá unos minutos para activar el cuerpo.',
        JSON.stringify(['Levantarse lentamente', 'Caminar por el espacio de trabajo']),
        IDS.messageWater,
        'Pausa para hidratarse',
        'Tomate una pausa breve y bebé un vaso de agua.',
        JSON.stringify(['Llenar un vaso de agua', 'Beber lentamente'])
      ]
    );

    await db.query(
      `INSERT INTO devices (id, user_id, machine_name, app_version, ip_address, last_seen)
       VALUES
         ($1, $2, $3, $4, $5, NOW() - INTERVAL '15 minutes'),
         ($6, $2, $7, $8, $9, NOW() - INTERVAL '4 hours')
       ON CONFLICT (id) DO UPDATE
       SET user_id = EXCLUDED.user_id,
           machine_name = EXCLUDED.machine_name,
           app_version = EXCLUDED.app_version,
           ip_address = EXCLUDED.ip_address,
           last_seen = EXCLUDED.last_seen,
           updated_at = NOW()`,
      [
        IDS.activeDevice,
        IDS.desktopUser,
        'QA-DESKTOP-01',
        '1.2.0',
        '192.168.10.10',
        IDS.inactiveDevice,
        'QA-DESKTOP-02',
        '1.1.4',
        '192.168.10.11'
      ]
    );

    await db.query(
      `INSERT INTO reminder_logs (id, device_id, message_id, shown_at)
       VALUES
         ($1, $2, $3, NOW() - INTERVAL '1 day'),
         ($4, $5, $6, NOW() - INTERVAL '2 hours')
       ON CONFLICT (id) DO UPDATE
       SET device_id = EXCLUDED.device_id,
           message_id = EXCLUDED.message_id,
           shown_at = EXCLUDED.shown_at`,
      [
        IDS.reminderLogOne,
        IDS.activeDevice,
        IDS.messageNeck,
        IDS.reminderLogTwo,
        IDS.activeDevice,
        IDS.messageWalk
      ]
    );

    process.stdout.write('Seed completed\n');
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exit(1);
});
