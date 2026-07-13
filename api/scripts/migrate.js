const path = require('path');
const { createAppPool } = require('../src/db/pool');
const { runMigrations } = require('../src/db/migrations');

async function main() {
  const db = createAppPool();
  try {
    await runMigrations(db, path.join(__dirname, '..', 'migrations'));
    process.stdout.write('Migrations completed\n');
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exit(1);
});
