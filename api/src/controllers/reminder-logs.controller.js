const reminderLogsService = require('../services/reminder-logs.service');
const { sendSuccess } = require('../lib/response');

async function create(req, res) {
  const data = await reminderLogsService.createReminderLog(req.db, req.auth.userId, req.validatedBody);
  return sendSuccess(res, data, 201);
}

module.exports = { create };
