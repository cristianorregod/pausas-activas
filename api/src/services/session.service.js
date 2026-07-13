const authSessionsRepository = require('../repositories/auth-sessions.repository');
const { createAccessToken, createRefreshToken, hashRefreshToken } = require('../lib/tokens');
const { addDays, addMinutes } = require('../lib/time');

function toTokenPayload(user, session, deviceId) {
  return {
    sub: user.id,
    sessionId: session.id,
    deviceId: deviceId || null,
    sessionType: session.session_type || session.sessionType,
    role: user.role,
    email: user.email,
    username: user.username || null
  };
}

async function createSessionBundle(db, env, user, { deviceId = null, sessionType }) {
  const now = new Date();
  const refreshToken = createRefreshToken();
  const refreshExpiresAt = addDays(now, env.refreshTokenTtlDays);
  const session = await authSessionsRepository.create(db, {
    userId: user.id,
    deviceId,
    sessionType,
    refreshTokenHash: hashRefreshToken(refreshToken),
    refreshExpiresAt,
    lastUsedAt: now
  });

  const accessTokenExpiresAt = addMinutes(now, env.accessTokenTtlMinutes);
  const accessToken = createAccessToken(toTokenPayload(user, session, deviceId), env);

  return {
    accessToken,
    accessTokenExpiresAt: accessTokenExpiresAt.toISOString(),
    refreshToken,
    refreshTokenExpiresAt: refreshExpiresAt.toISOString(),
    session
  };
}

async function rotateSessionBundle(db, env, sessionRow) {
  const now = new Date();
  const refreshToken = createRefreshToken();
  const refreshExpiresAt = addDays(now, env.refreshTokenTtlDays);
  const updatedSession = await authSessionsRepository.rotate(db, sessionRow.id, {
    refreshTokenHash: hashRefreshToken(refreshToken),
    refreshExpiresAt,
    lastUsedAt: now
  });

  const user = {
    id: sessionRow.user_id,
    email: sessionRow.email,
    username: sessionRow.username,
    role: sessionRow.role
  };
  const accessTokenExpiresAt = addMinutes(now, env.accessTokenTtlMinutes);
  const accessToken = createAccessToken(toTokenPayload(user, updatedSession, sessionRow.device_id), env);

  return {
    accessToken,
    accessTokenExpiresAt: accessTokenExpiresAt.toISOString(),
    refreshToken,
    refreshTokenExpiresAt: refreshExpiresAt.toISOString(),
    session: updatedSession
  };
}

module.exports = { createSessionBundle, rotateSessionBundle };
