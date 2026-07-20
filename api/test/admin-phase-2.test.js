const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createTestDb } = require('./helpers/test-db');
const { createTestApp } = require('./helpers/app');
const { hashPassword } = require('../src/lib/passwords');

async function bootstrap() {
  const { pool } = await createTestDb();
  const app = createTestApp(pool);
  return { pool, app };
}

async function insertUser(pool, {
  id,
  username = null,
  email,
  password = null,
  role = 'user',
  isActive = true
}) {
  const passwordHash = password ? await hashPassword(password) : null;
  await pool.query(
    `INSERT INTO users (id, username, email, password_hash, role, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, username, email, passwordHash, role, isActive]
  );

  const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0];
}

async function loginAdmin(app, email = 'admin@example.com', password = 'secret123') {
  return request(app).post('/v1/auth/login').send({ email, password });
}

test('POST /v1/auth/login authenticates an admin web session with email credentials only', async () => {
  const { pool, app } = await bootstrap();
  await insertUser(pool, {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    username: 'admin',
    email: 'admin@example.com',
    password: 'secret123',
    role: 'admin'
  });

  const response = await loginAdmin(app, 'admin@example.com');
  const usernameResponse = await request(app).post('/v1/auth/login').send({
    email: 'admin',
    password: 'secret123'
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.user.username, 'admin');
  assert.equal(response.body.data.user.role, 'admin');
  assert.equal(usernameResponse.status, 422);
  assert.equal(usernameResponse.body.error.code, 'VALIDATION_ERROR');

  const sessions = await pool.query('SELECT * FROM auth_sessions');
  assert.equal(sessions.rowCount, 1);
  assert.equal(sessions.rows[0].session_type, 'web-admin');
  assert.equal(sessions.rows[0].device_id, null);

  await pool.end();
});

test('POST /v1/auth/login rejects invalid password and disabled admins', async () => {
  const { pool, app } = await bootstrap();
  await insertUser(pool, {
    id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    username: 'disabled-admin',
    email: 'disabled-admin@example.com',
    password: 'secret123',
    role: 'admin',
    isActive: false
  });
  await insertUser(pool, {
    id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
    username: 'admin-two',
    email: 'admin-two@example.com',
    password: 'secret123',
    role: 'admin'
  });

  const invalidPassword = await request(app).post('/v1/auth/login').send({
    email: 'admin-two@example.com',
    password: 'wrongpass'
  });
  const disabledResponse = await request(app).post('/v1/auth/login').send({
    email: 'disabled-admin@example.com',
    password: 'secret123'
  });

  assert.equal(invalidPassword.status, 401);
  assert.equal(disabledResponse.status, 403);

  await pool.end();
});

test('admin web sessions can refresh and logout', async () => {
  const { pool, app } = await bootstrap();
  await insertUser(pool, {
    id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
    username: 'admin-refresh',
    email: 'admin-refresh@example.com',
    password: 'secret123',
    role: 'admin'
  });

  const loginResponse = await request(app).post('/v1/auth/login').send({
    email: 'admin-refresh@example.com',
    password: 'secret123'
  });
  const refreshResponse = await request(app).post('/v1/auth/refresh').send({
    refreshToken: loginResponse.body.data.refreshToken
  });
  const logoutResponse = await request(app)
    .post('/v1/auth/logout')
    .set('Authorization', `Bearer ${refreshResponse.body.data.accessToken}`);
  const accessAfterLogout = await request(app)
    .get('/v1/admin/users')
    .set('Authorization', `Bearer ${refreshResponse.body.data.accessToken}`);

  assert.equal(refreshResponse.status, 200);
  assert.notEqual(refreshResponse.body.data.refreshToken, loginResponse.body.data.refreshToken);
  assert.equal(logoutResponse.status, 204);
  assert.equal(accessAfterLogout.status, 401);

  await pool.end();
});

test('desktop sessions cannot access admin routes', async () => {
  const { pool, app } = await bootstrap();

  const registration = await request(app).post('/v1/auth/register-device').send({
    email: 'user@example.com',
    machineName: 'DESKTOP-01',
    appVersion: '1.0.0',
    ipAddress: '192.168.1.10'
  });

  const response = await request(app)
    .get('/v1/admin/users')
    .set('Authorization', `Bearer ${registration.body.data.accessToken}`);

  assert.equal(response.status, 403);

  await pool.end();
});

test('admin schedules lifecycle enforces activation and edit rules', async () => {
  const { pool, app } = await bootstrap();
  await insertUser(pool, {
    id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    username: 'schedule-admin',
    email: 'schedule-admin@example.com',
    password: 'secret123',
    role: 'admin'
  });

  const loginResponse = await loginAdmin(app, 'schedule-admin@example.com', 'secret123');
  const token = loginResponse.body.data.accessToken;

  const createResponse = await request(app)
    .post('/v1/admin/schedules')
    .set('Authorization', `Bearer ${token}`)
    .send({
      label: 'Marathon schedule',
      durationSeconds: 20,
      times: ['9:00', '12:00', '15:00']
    });

  assert.equal(createResponse.status, 201);
  assert.equal(createResponse.body.data.createdBy.username, 'schedule-admin');
  assert.deepEqual(createResponse.body.data.times, ['09:00', '12:00', '15:00']);

  const listResponse = await request(app)
    .get('/v1/admin/schedules')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(listResponse.status, 200);
  assert.deepEqual(
    listResponse.body.data.find((schedule) => schedule.id === createResponse.body.data.id).times,
    ['09:00', '12:00', '15:00']
  );

  const updateDraftResponse = await request(app)
    .patch(`/v1/admin/schedules/${createResponse.body.data.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ times: ['08:30', '14:30'] });

  assert.equal(updateDraftResponse.status, 200);
  assert.deepEqual(updateDraftResponse.body.data.times, ['08:30', '14:30']);

  const activateResponse = await request(app)
    .post(`/v1/admin/schedules/${createResponse.body.data.id}/activate`)
    .set('Authorization', `Bearer ${token}`)
    .send();

  assert.equal(activateResponse.status, 200);
  assert.equal(activateResponse.body.data.activated.id, createResponse.body.data.id);
  assert.equal(activateResponse.body.data.deactivated.id, '11111111-1111-1111-1111-111111111111');
  assert.deepEqual(activateResponse.body.data.activated.times, ['08:30', '14:30']);
  assert.deepEqual(activateResponse.body.data.deactivated.times, ['10:00', '12:00', '15:00']);

  const updateActiveResponse = await request(app)
    .patch(`/v1/admin/schedules/${createResponse.body.data.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ label: 'Cannot update active' });
  const deleteActiveResponse = await request(app)
    .delete(`/v1/admin/schedules/${createResponse.body.data.id}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(updateActiveResponse.status, 409);
  assert.equal(deleteActiveResponse.status, 409);

  await pool.end();
});

test('admin schedules reject duplicate and empty times', async () => {
  const { pool, app } = await bootstrap();
  await insertUser(pool, {
    id: '17171717-1717-1717-1717-171717171717',
    username: 'schedule-validator',
    email: 'schedule-validator@example.com',
    password: 'secret123',
    role: 'admin'
  });

  const loginResponse = await loginAdmin(app, 'schedule-validator@example.com', 'secret123');
  const token = loginResponse.body.data.accessToken;

  const duplicateResponse = await request(app)
    .post('/v1/admin/schedules')
    .set('Authorization', `Bearer ${token}`)
    .send({
      label: 'Duplicate times',
      durationSeconds: 20,
      times: ['09:00', '9:00']
    });

  const emptyResponse = await request(app)
    .post('/v1/admin/schedules')
    .set('Authorization', `Bearer ${token}`)
    .send({
      label: 'Empty times',
      durationSeconds: 20,
      times: []
    });

  assert.equal(duplicateResponse.status, 422);
  assert.equal(emptyResponse.status, 422);

  await pool.end();
});

test('admin messages CRUD works', async () => {
  const { pool, app } = await bootstrap();
  await insertUser(pool, {
    id: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
    username: 'messages-admin',
    email: 'messages-admin@example.com',
    password: 'secret123',
    role: 'admin'
  });

  const loginResponse = await loginAdmin(app, 'messages-admin@example.com', 'secret123');
  const token = loginResponse.body.data.accessToken;

  const createResponse = await request(app)
    .post('/v1/admin/messages')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Pausa para hidratarse',
      content: 'Recordá tomar un vaso de agua ahora.',
      exercises: ['Levantarse', 'Tomar agua'],
      isActive: true
    });
  const updateResponse = await request(app)
    .patch(`/v1/admin/messages/${createResponse.body.data.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Pausa de hidratación actualizada', exercises: ['Respirar profundo'], isActive: false });
  const deleteResponse = await request(app)
    .delete(`/v1/admin/messages/${createResponse.body.data.id}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(createResponse.status, 201);
  assert.equal(createResponse.body.data.title, 'Pausa para hidratarse');
  assert.deepEqual(createResponse.body.data.exercises, ['Levantarse', 'Tomar agua']);
  assert.equal(updateResponse.status, 200);
  assert.equal(updateResponse.body.data.title, 'Pausa de hidratación actualizada');
  assert.deepEqual(updateResponse.body.data.exercises, ['Respirar profundo']);
  assert.equal(updateResponse.body.data.isActive, false);
  assert.equal(deleteResponse.status, 204);

  await pool.end();
});

test('admin users CRUD enforces duplicates, immutable email, and self-protection', async () => {
  const { pool, app } = await bootstrap();
  await insertUser(pool, {
    id: '12121212-1212-1212-1212-121212121212',
    username: 'users-admin',
    email: 'users-admin@example.com',
    password: 'secret123',
    role: 'admin'
  });

  const loginResponse = await loginAdmin(app, 'users-admin@example.com', 'secret123');
  const token = loginResponse.body.data.accessToken;

  const createResponse = await request(app)
    .post('/v1/admin/users')
    .set('Authorization', `Bearer ${token}`)
    .send({
      username: 'managed-user',
      email: 'managed-user@example.com',
      password: 'password123',
      role: 'user'
    });

  const duplicateResponse = await request(app)
    .post('/v1/admin/users')
    .set('Authorization', `Bearer ${token}`)
    .send({
      username: 'managed-user',
      email: 'another@example.com',
      password: 'password123',
      role: 'user'
    });

  const immutableEmailResponse = await request(app)
    .patch(`/v1/admin/users/${createResponse.body.data.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ email: 'updated@example.com' });

  const selfDeactivateResponse = await request(app)
    .patch('/v1/admin/users/12121212-1212-1212-1212-121212121212')
    .set('Authorization', `Bearer ${token}`)
    .send({ isActive: false });

  const selfDeleteResponse = await request(app)
    .delete('/v1/admin/users/12121212-1212-1212-1212-121212121212')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(createResponse.status, 201);
  assert.equal(duplicateResponse.status, 409);
  assert.equal(immutableEmailResponse.status, 409);
  assert.equal(selfDeactivateResponse.status, 409);
  assert.equal(selfDeleteResponse.status, 409);

  await pool.end();
});

test('admin devices endpoint filters active and inactive devices', async () => {
  const { pool, app } = await bootstrap();
  await insertUser(pool, {
    id: '13131313-1313-1313-1313-131313131313',
    username: 'devices-admin',
    email: 'devices-admin@example.com',
    password: 'secret123',
    role: 'admin'
  });
  await insertUser(pool, {
    id: '14141414-1414-1414-1414-141414141414',
    username: 'device-user',
    email: 'device-user@example.com'
  });

  await pool.query(
    `INSERT INTO devices (id, user_id, machine_name, app_version, ip_address, last_seen)
     VALUES
     ('15151515-1515-1515-1515-151515151515', '14141414-1414-1414-1414-141414141414', 'ACTIVE-PC', '1.0.0', '10.0.0.1', NOW()),
     ('16161616-1616-1616-1616-161616161616', '14141414-1414-1414-1414-141414141414', 'INACTIVE-PC', '1.0.0', '10.0.0.2', NOW() - INTERVAL '3 hours')`
  );

  const loginResponse = await loginAdmin(app, 'devices-admin@example.com', 'secret123');
  const token = loginResponse.body.data.accessToken;

  const activeResponse = await request(app)
    .get('/v1/admin/devices?status=active')
    .set('Authorization', `Bearer ${token}`);
  const inactiveResponse = await request(app)
    .get('/v1/admin/devices?status=inactive')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(activeResponse.status, 200);
  assert.equal(activeResponse.body.data.length, 1);
  assert.equal(activeResponse.body.data[0].machineName, 'ACTIVE-PC');
  assert.equal(inactiveResponse.status, 200);
  assert.equal(inactiveResponse.body.data.length, 1);
  assert.equal(inactiveResponse.body.data[0].machineName, 'INACTIVE-PC');

  await pool.end();
});

test('admin reminder reports return filters and summary data', async () => {
  const { pool, app } = await bootstrap();
  await insertUser(pool, {
    id: '17171717-1717-1717-1717-171717171717',
    username: 'reports-admin',
    email: 'reports-admin@example.com',
    password: 'secret123',
    role: 'admin'
  });
  await insertUser(pool, {
    id: '18181818-1818-1818-1818-181818181818',
    username: 'report-user',
    email: 'report-user@example.com'
  });

  await pool.query(
    `INSERT INTO devices (id, user_id, machine_name, app_version, ip_address, last_seen)
     VALUES ('19191919-1919-1919-1919-191919191919', '18181818-1818-1818-1818-181818181818', 'REPORT-PC', '1.0.0', '10.0.0.3', NOW())`
  );
  await pool.query(
    `INSERT INTO reminder_logs (id, device_id, message_id, shown_at)
     VALUES
     ('20202020-2020-2020-2020-202020202020', '19191919-1919-1919-1919-191919191919', '22222222-2222-2222-2222-222222222221', '2024-11-20T10:00:00Z'),
     ('21212121-2121-2121-2121-212121212121', '19191919-1919-1919-1919-191919191919', '22222222-2222-2222-2222-222222222222', '2024-11-21T10:00:00Z')`
  );

  const loginResponse = await loginAdmin(app, 'reports-admin@example.com', 'secret123');
  const token = loginResponse.body.data.accessToken;

  const response = await request(app)
    .get('/v1/admin/reports/reminders?from=2024-11-20T00:00:00Z&to=2024-11-20T23:59:59Z')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.meta.summary.totalReminders, 1);
  assert.equal(response.body.meta.summary.uniqueDevices, 1);
  assert.equal(response.body.data[0].device.machineName, 'REPORT-PC');

  await pool.end();
});
