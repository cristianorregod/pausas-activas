const { AppError } = require('../lib/errors');
const { sendError } = require('../lib/response');

function errorHandler(error, _req, res, _next) {
  if (!(error instanceof AppError)) {
    return sendError(res, error);
  }

  return sendError(res, error);
}

module.exports = { errorHandler };
