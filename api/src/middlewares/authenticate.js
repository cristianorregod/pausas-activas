const { unauthorized, forbidden } = require('../lib/errors');
const { verifyAccessToken } = require('../lib/tokens');
const authSessionsRepository = require('../repositories/auth-sessions.repository');

function authenticate(env) {
  return async function authenticateRequest(req, _res, next) {
    try {
      const authorization = req.headers.authorization || '';
      const [, token] = authorization.split(' ');
      if (!token) {
        return next(unauthorized('Access token is required'));
      }

      const payload = verifyAccessToken(token, env);
      const session = await authSessionsRepository.findActiveById(req.db, payload.sessionId);

      if (!session || session.revoked_at) {
        return next(unauthorized('Session is no longer valid'));
      }

      if (new Date(session.refresh_expires_at) <= new Date()) {
        return next(unauthorized('Session has expired'));
      }

      if (!session.is_active) {
        return next(forbidden('User account is disabled'));
      }

      req.auth = {
        userId: session.user_id,
        sessionId: session.id,
        deviceId: session.device_id,
        sessionType: session.session_type,
        role: session.role,
        email: session.email,
        username: session.username || null
      };

      return next();
    } catch (_error) {
      return next(unauthorized('Invalid or expired access token'));
    }
  };
}

module.exports = { authenticate };
