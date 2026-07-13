const express = require('express');
const reminderLogsController = require('../controllers/reminder-logs.controller');
const { asyncHandler } = require('../lib/async-handler');
const { authenticate } = require('../middlewares/authenticate');
const { requireSessionType } = require('../middlewares/authorize');
const { validate } = require('../middlewares/validate');
const { createReminderLogSchema } = require('../schemas/reminder-logs.schemas');

function createReminderLogsRouter(env) {
  const router = express.Router();
  router.post('/', authenticate(env), requireSessionType('desktop'), validate(createReminderLogSchema), asyncHandler(reminderLogsController.create));
  return router;
}

module.exports = { createReminderLogsRouter };
