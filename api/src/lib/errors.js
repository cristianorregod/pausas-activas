class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function badRequest(message, details) {
  return new AppError(400, 'BAD_REQUEST', message, details);
}

function unauthorized(message = 'Unauthorized') {
  return new AppError(401, 'UNAUTHORIZED', message);
}

function forbidden(message = 'Forbidden') {
  return new AppError(403, 'FORBIDDEN', message);
}

function notFound(message = 'Resource not found') {
  return new AppError(404, 'NOT_FOUND', message);
}

function conflict(message, details) {
  return new AppError(409, 'CONFLICT', message, details);
}

function validationError(message, details) {
  return new AppError(422, 'VALIDATION_ERROR', message, details);
}

module.exports = {
  AppError,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  validationError
};
