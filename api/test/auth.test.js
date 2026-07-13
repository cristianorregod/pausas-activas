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

test('POST /v1/auth/register-device creates a user and session', async () => {
  const { pool, app } = await bootstrap();

  const response = await request(app)
    .post('/v1/auth/register-device')
    .send({
      email: 'user@example.com',
      machineName: 'DESKTOP-01',
      appVersion: '1.0.0',
      ipAddress: '192.168.1.10'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.user.email, 'user@example.com');
  assert.match(response.body.data.refreshToken, /^rt_/);

  const users = await pool.query('SELECT * FROM users');
  const sessions = await pool.query('SELECT * FROM auth_sessions');
  assert.equal(users.rowCount, 1);
  assert.equal(sessions.rowCount, 1);
  assert.notEqual(sessions.rows[0].refresh_token_hash, response.body.data.refreshToken);

  await pool.end();
});

test('POST /v1/auth/register-device reuses user and updates existing device', async () => {
  const { pool, app } = await bootstrap();

  await request(app).post('/v1/auth/register-device').send({
    email: 'user@example.com',
    machineName: 'DESKTOP-01',
    appVersion: '1.0.0',
    ipAddress: '192.168.1.10'
  });

  const response = await request(app).post('/v1/auth/register-device').send({
    email: 'user@example.com',
    machineName: 'DESKTOP-01',
    appVersion: '1.1.0',
    ipAddress: '192.168.1.99'
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.device.appVersion, '1.1.0');

  const users = await pool.query('SELECT * FROM users');
  const devices = await pool.query('SELECT * FROM devices');
  assert.equal(users.rowCount, 1);
  assert.equal(devices.rowCount, 1);
  assert.equal(devices.rows[0].ip_address, '192.168.1.99');

  await pool.end();
});

test('POST /v1/auth/register-device rejects inactive users', async () => {
  const { pool, app } = await bootstrap();

  await pool.query(
    `INSERT INTO users (id, email, role, is_active)
     VALUES ('33333333-3333-3333-3333-333333333333', 'disabled@example.com', 'user', FALSE)`
  );

  const response = await request(app).post('/v1/auth/register-device').send({
    email: 'disabled@example.com',
    machineName: 'DESKTOP-01',
    appVersion: '1.0.0',
    ipAddress: '192.168.1.10'
  });

  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, 'FORBIDDEN');

  await pool.end();
});

test('POST /v1/auth/refresh rotates the refresh token', async () => {
  const { pool, app } = await bootstrap();

  const registration = await request(app).post('/v1/auth/register-device').send({
    email: 'refresh@example.com',
    machineName: 'DESKTOP-01',
    appVersion: '1.0.0',
    ipAddress: '192.168.1.10'
  });

  const response = await request(app).post('/v1/auth/refresh').send({
    refreshToken: registration.body.data.refreshToken
  });

  assert.equal(response.status, 200);
  assert.notEqual(response.body.data.refreshToken, registration.body.data.refreshToken);

  const reusedOldToken = await request(app).post('/v1/auth/refresh').send({
    refreshToken: registration.body.data.refreshToken
  });

  assert.equal(reusedOldToken.status, 401);

  await pool.end();
});

test('POST /v1/auth/logout revokes the current session', async () => {
  const { pool, app } = await bootstrap();

  const registration = await request(app).post('/v1/auth/register-device').send({
    email: 'logout@example.com',
    machineName: 'DESKTOP-01',
    appVersion: '1.0.0',
    ipAddress: '192.168.1.10'
  });

  const logoutResponse = await request(app)
    .post('/v1/auth/logout')
    .set('Authorization', `Bearer ${registration.body.data.accessToken}`)
    .send();

  assert.equal(logoutResponse.status, 204);

  const configResponse = await request(app)
    .get('/v1/config')
    .set('Authorization', `Bearer ${registration.body.data.accessToken}`);

  assert.equal(configResponse.status, 401);

  await pool.end();
});
