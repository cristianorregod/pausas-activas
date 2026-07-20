const fs = require('fs/promises');
const path = require('path');
const { quoteIdentifier } = require('./schema');

const MIGRATIONS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    id TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
`;

async function runMigrations(db, migrationsDir, schemaName = 'public') {
  const quotedSchema = quoteIdentifier(schemaName);

  await db.query(`CREATE SCHEMA IF NOT EXISTS ${quotedSchema}`);
  await db.query(`SET search_path TO ${quotedSchema}, public`);
  await db.query(MIGRATIONS_TABLE_SQL);

  const entries = await fs.readdir(migrationsDir);
  const files = entries.filter((file) => file.endsWith('.sql')).sort();

  for (const file of files) {
    const alreadyApplied = await db.query('SELECT 1 FROM schema_migrations WHERE id = $1', [file]);
    if (alreadyApplied.rowCount > 0) {
      continue;
    }

    const migrationSql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
    await db.query('BEGIN');
    try {
      await db.query(migrationSql);
      await db.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  }
}

module.exports = { runMigrations };
