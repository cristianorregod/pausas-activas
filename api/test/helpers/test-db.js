const path = require('path');
const { newDb } = require('pg-mem');
const { runMigrations } = require('../../src/db/migrations');

async function createTestDb() {
  const memoryDb = newDb();
  const { Pool } = memoryDb.adapters.createPg();
  const pool = new Pool();

  await runMigrations(pool, path.join(__dirname, '..', '..', 'migrations'));

  return { pool };
}

module.exports = { createTestDb };
