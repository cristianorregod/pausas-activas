const express = require('express');
const { createAuthRouter } = require('./auth.routes');
const { createConfigRouter } = require('./config.routes');
const { createDevicesRouter } = require('./devices.routes');
const { createReminderLogsRouter } = require('./reminder-logs.routes');
const { createAdminRouter } = require('./admin.routes');
const { sendSuccess } = require('../lib/response');

function createApiRouter(env) {
  const router = express.Router();

  router.get('/health', (_req, res) => sendSuccess(res, { status: 'ok' }, 200));
  router.use('/auth', createAuthRouter(env));
  router.use('/config', createConfigRouter(env));
  router.use('/devices', createDevicesRouter(env));
  router.use('/reminder-logs', createReminderLogsRouter(env));
  router.use('/admin', createAdminRouter(env));

  return router;
}

module.exports = { createApiRouter };
