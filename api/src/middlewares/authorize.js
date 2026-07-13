const { forbidden } = require('../lib/errors');

function requireSessionType(sessionType) {
  return function requireTypedSession(req, _res, next) {
    if (req.auth.sessionType !== sessionType) {
      return next(forbidden(`${sessionType} session is required`));
    }

    return next();
  };
}

function requireAdmin(req, _res, next) {
  if (req.auth.role !== 'admin') {
    return next(forbidden('Admin access is required'));
  }

  if (req.auth.sessionType !== 'web-admin') {
    return next(forbidden('Admin web session is required'));
  }

  return next();
}

module.exports = {
  requireAdmin,
  requireSessionType
};
