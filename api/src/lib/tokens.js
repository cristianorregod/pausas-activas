const crypto = require('crypto');
const jwt = require('jsonwebtoken');

function createAccessToken(payload, env) {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: `${env.accessTokenTtlMinutes}m`
  });
}

function verifyAccessToken(token, env) {
  return jwt.verify(token, env.jwtSecret);
}

function createRefreshToken() {
  return `rt_${crypto.randomBytes(48).toString('hex')}`;
}

function hashRefreshToken(refreshToken) {
  return crypto.createHash('sha256').update(refreshToken).digest('hex');
}

module.exports = {
  createAccessToken,
  verifyAccessToken,
  createRefreshToken,
  hashRefreshToken
};
