const { getEnv } = require('./config/env');
const { createAppPool } = require('./db/pool');
const { createApp } = require('./app');

const env = getEnv();
const db = createAppPool();
const app = createApp({ db, env });

app.listen(env.port, () => {
  process.stdout.write(`Server listening on port ${env.port}\n`);
});
