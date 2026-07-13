const { query } = require('../db/query');
const { createId } = require('../lib/ids');

async function create(db, session) {
  const result = await query(
    db,
    `INSERT INTO auth_sessions (
      id,
      user_id,
      device_id,
      session_type,
      refresh_token_hash,
      refresh_expires_at,
      last_used_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *`,
    [
      createId(),
      session.userId,
      session.deviceId || null,
      session.sessionType,
      session.refreshTokenHash,
      session.refreshExpiresAt,
      session.lastUsedAt
    ]
  );

  return result.rows[0];
}

async function findByRefreshTokenHash(db, refreshTokenHash) {
  const result = await query(
    db,
    `SELECT s.*, u.email, u.username, u.role, u.is_active, d.machine_name
     FROM auth_sessions s
     JOIN users u ON u.id = s.user_id
     LEFT JOIN devices d ON d.id = s.device_id
     WHERE s.refresh_token_hash = $1`,
    [refreshTokenHash]
  );
  return result.rows[0] || null;
}

async function findActiveById(db, id) {
  const result = await query(
    db,
    `SELECT s.*, u.email, u.username, u.role, u.is_active
     FROM auth_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function rotate(db, id, { refreshTokenHash, refreshExpiresAt, lastUsedAt }) {
  const result = await query(
    db,
    `UPDATE auth_sessions
     SET refresh_token_hash = $2,
         refresh_expires_at = $3,
         last_used_at = $4,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, refreshTokenHash, refreshExpiresAt, lastUsedAt]
  );

  return result.rows[0] || null;
}

async function revoke(db, id, revokedAt = new Date()) {
  const result = await query(
    db,
    `UPDATE auth_sessions
     SET revoked_at = $2,
         updated_at = NOW()
     WHERE id = $1 AND revoked_at IS NULL
     RETURNING *`,
    [id, revokedAt]
  );
  return result.rows[0] || null;
}

module.exports = { create, findByRefreshTokenHash, findActiveById, rotate, revoke };
