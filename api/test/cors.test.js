const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createTestDb } = require('./helpers/test-db');
const { createTestApp } = require('./helpers/app');

test('app enables CORS for all origins', async () => {
  const { pool } = await createTestDb();
  const app = createTestApp(pool);

  const response = await request(app)
    .get('/v1/unknown-route')
    .set('Origin', 'https://example.com');

  assert.equal(response.status, 404);
  assert.equal(response.headers['access-control-allow-origin'], '*');

  await pool.end();
});
