const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createTestDb } = require('./helpers/test-db');
const { createTestApp } = require('./helpers/app');

async function bootstrap() {
  const { pool } = await createTestDb();
  const app = createTestApp(pool);
  return { pool, app };
}

async function register(app, email, machineName = 'DESKTOP-01') {
  return request(app).post('/v1/auth/register-device').send({
    email,
    machineName,
    appVersion: '1.0.0',
    ipAddress: '192.168.1.10'
  });
}

test('GET /v1/config returns 404 when no active schedule exists', async () => {
  const { pool, app } = await bootstrap();
  await pool.query('UPDATE schedules SET is_active = FALSE');
  const registration = await register(app, 'config404@example.com');

  const response = await request(app)
    .get('/v1/config')
    .set('Authorization', `Bearer ${registration.body.data.accessToken}`);

  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'NOT_FOUND');

  await pool.end();
});

test('GET /v1/config falls back to the default generic message', async () => {
  const { pool, app } = await bootstrap();
  await pool.query('UPDATE messages SET is_active = FALSE');
  const registration = await register(app, 'configfallback@example.com');

  const response = await request(app)
    .get('/v1/config')
    .set('Authorization', `Bearer ${registration.body.data.accessToken}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.schedule.times, ['10:00', '12:00', '15:00']);
  assert.deepEqual(response.body.data.messages, [
    {
      id: null,
      title: 'Pausa activa',
      exercises: [],
      content: 'Es momento de tomar una pausa activa.'
    }
  ]);

  await pool.end();
});

test('PATCH /v1/devices/heartbeat rejects devices owned by another user', async () => {
  const { app, pool } = await bootstrap();
  const firstUser = await register(app, 'owner1@example.com', 'OWNER-DEVICE');
  const secondUser = await register(app, 'owner2@example.com', 'OTHER-DEVICE');

  const response = await request(app)
    .patch('/v1/devices/heartbeat')
    .set('Authorization', `Bearer ${secondUser.body.data.accessToken}`)
    .send({
      deviceId: firstUser.body.data.device.id,
      appVersion: '1.2.0'
    });

  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, 'FORBIDDEN');

  await pool.end();
});

test('POST /v1/reminder-logs creates a reminder log for an owned device', async () => {
  const { app, pool } = await bootstrap();
  const registration = await register(app, 'logs@example.com');

  const response = await request(app)
    .post('/v1/reminder-logs')
    .set('Authorization', `Bearer ${registration.body.data.accessToken}`)
    .send({
      deviceId: registration.body.data.device.id,
      messageId: null,
      shownAt: '2026-07-12T18:00:00.000Z'
    });

  assert.equal(response.status, 201);
  assert.ok(response.body.data.id);

  const logs = await pool.query('SELECT * FROM reminder_logs');
  assert.equal(logs.rowCount, 1);
  assert.equal(logs.rows[0].device_id, registration.body.data.device.id);
  assert.equal(logs.rows[0].message_id, null);

  await pool.end();
});
