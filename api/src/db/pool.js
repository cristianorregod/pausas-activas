const { Pool } = require('pg');
const { getEnv } = require('../config/env');
const { quoteIdentifier } = require('./schema');

function createPool(databaseUrl, databaseSchema = 'public') {
  const quotedSchema = quoteIdentifier(databaseSchema);

  return new Pool({
    connectionString: databaseUrl,
    options: `-c search_path=${quotedSchema},public`,
    ssl: false
  });
}

function createAppPool() {
  const env = getEnv();
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is required');
  }

  return createPool(env.databaseUrl, env.databaseSchema);
}

module.exports = { createPool, createAppPool };
