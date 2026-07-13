const { notFound } = require('../lib/errors');

function notFoundHandler(_req, _res, next) {
  next(notFound('Route not found'));
}

module.exports = { notFoundHandler };
