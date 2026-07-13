const reportsService = require('../services/admin-reports.service');
const { sendSuccess } = require('../lib/response');

async function reminderReport(req, res) {
  const result = await reportsService.getReminderReport(req.db, req.validatedQuery);
  return sendSuccess(res, result.data, 200, result.meta);
}

module.exports = { reminderReport };
