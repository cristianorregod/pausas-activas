const path = require('path');
const { getEnv } = require('../src/config/env');
const { createAppPool } = require('../src/db/pool');
const { runMigrations } = require('../src/db/migrations');

async function main() {
  const env = getEnv();
  const db = createAppPool();
  try {
    await runMigrations(db, path.join(__dirname, '..', 'migrations'), env.databaseSchema);
    process.stdout.write('Migrations completed\n');
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exit(1);
});
