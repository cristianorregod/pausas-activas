const { createApp } = require('../../src/app');

function createTestApp(pool) {
  return createApp({
    db: pool,
    env: {
      nodeEnv: 'test',
      port: 0,
      databaseUrl: '',
      jwtSecret: 'test-secret',
      accessTokenTtlMinutes: 15,
      refreshTokenTtlDays: 30
    }
  });
}

module.exports = { createTestApp };
