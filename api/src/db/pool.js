const { Pool } = require('pg');
const { getEnv } = require('../config/env');

function createPool(databaseUrl) {
  return new Pool({
    connectionString: databaseUrl,
    ssl: false
  });
}

function createAppPool() {
  const env = getEnv();
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is required');
  }

  return createPool(env.databaseUrl);
}

module.exports = { createPool, createAppPool };
