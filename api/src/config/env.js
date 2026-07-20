const dotenv = require('dotenv');

dotenv.config();

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function getEnv() {
  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: toInt(process.env.PORT, 3000),
    databaseUrl: process.env.DATABASE_URL || '',
    databaseSchema: process.env.DATABASE_SCHEMA || 'pausas_activas',
    jwtSecret: process.env.JWT_SECRET || 'development-secret',
    accessTokenTtlMinutes: toInt(process.env.ACCESS_TOKEN_TTL_MINUTES, 720),
    refreshTokenTtlDays: toInt(process.env.REFRESH_TOKEN_TTL_DAYS, 30)
  };
}

module.exports = { getEnv };
