function nowIso() {
  return new Date().toISOString();
}

function sendSuccess(res, data, status = 200, meta = {}) {
  return res.status(status).json({
    data,
    meta: {
      timestamp: nowIso(),
      ...meta
    }
  });
}

function sendError(res, error) {
  const status = error.status || 500;
  const code = error.code || 'INTERNAL_ERROR';
  const message = error.status ? error.message : 'Unexpected server error';

  const payload = {
    error: {
      code,
      message
    }
  };

  if (error.details) {
    payload.error.details = error.details;
  }

  return res.status(status).json(payload);
}

module.exports = { sendSuccess, sendError };
