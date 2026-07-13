const usersRepository = require('../repositories/users.repository');
const authSessionsRepository = require('../repositories/auth-sessions.repository');
const devicesService = require('./devices.service');
const sessionService = require('./session.service');
const { forbidden, unauthorized } = require('../lib/errors');
const { hashRefreshToken } = require('../lib/tokens');
const { verifyPassword } = require('../lib/passwords');
const { camelizeRow } = require('../lib/case');

async function registerDevice(db, env, payload) {
  let user = await usersRepository.findByEmail(db, payload.email);
  if (!user) {
    user = await usersRepository.create(db, { email: payload.email });
  }

  if (!user.is_active) {
    throw forbidden('User account is disabled');
  }

  const { device, created } = await devicesService.upsertDevice(db, user.id, payload);
  const tokens = await sessionService.createSessionBundle(db, env, user, {
    deviceId: device.id,
    sessionType: 'desktop'
  });

  return {
    status: created ? 201 : 200,
    data: {
      accessToken: tokens.accessToken,
      accessTokenExpiresAt: tokens.accessTokenExpiresAt,
      refreshToken: tokens.refreshToken,
      refreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      },
      device: {
        id: device.id,
        machineName: device.machine_name,
        appVersion: device.app_version,
        lastSeen: device.last_seen
      }
    }
  };
}

async function login(db, env, payload) {
  const user = await usersRepository.findByEmail(db, payload.email);
  if (!user) {
    throw unauthorized('Invalid credentials');
  }

  if (!user.is_active) {
    throw forbidden('User account is disabled');
  }

  if (user.role !== 'admin') {
    throw forbidden('Admin access is required');
  }

  const passwordMatches = await verifyPassword(payload.password, user.password_hash);
  if (!passwordMatches) {
    throw unauthorized('Invalid credentials');
  }

  const tokens = await sessionService.createSessionBundle(db, env, user, {
    sessionType: 'web-admin'
  });

  return {
    accessToken: tokens.accessToken,
    accessTokenExpiresAt: tokens.accessTokenExpiresAt,
    refreshToken: tokens.refreshToken,
    refreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    }
  };
}

async function refresh(db, env, refreshToken) {
  const session = await authSessionsRepository.findByRefreshTokenHash(db, hashRefreshToken(refreshToken));
  if (!session || session.revoked_at) {
    throw unauthorized('Refresh token is invalid');
  }

  if (new Date(session.refresh_expires_at) <= new Date()) {
    throw unauthorized('Refresh token has expired');
  }

  if (!session.is_active) {
    throw forbidden('User account is disabled');
  }

  const tokens = await sessionService.rotateSessionBundle(db, env, session);
  return {
    accessToken: tokens.accessToken,
    accessTokenExpiresAt: tokens.accessTokenExpiresAt,
    refreshToken: tokens.refreshToken,
    refreshTokenExpiresAt: tokens.refreshTokenExpiresAt
  };
}

async function logout(db, sessionId) {
  await authSessionsRepository.revoke(db, sessionId);
}

async function registerAuthenticatedDevice(db, userId, payload) {
  const { device, created } = await devicesService.upsertDevice(db, userId, payload);
  const serialized = camelizeRow(device);
  return {
    status: created ? 201 : 200,
    data: serialized
  };
}

module.exports = {
  registerDevice,
  login,
  refresh,
  logout,
  registerAuthenticatedDevice
};
