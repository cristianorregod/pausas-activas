const schedulesService = require('../services/admin-schedules.service');
const { sendSuccess } = require('../lib/response');

async function list(req, res) {
  const result = await schedulesService.listSchedules(req.db, req.validatedQuery);
  return sendSuccess(res, result.data, 200, result.meta);
}

async function create(req, res) {
  const data = await schedulesService.createSchedule(req.db, req.auth.userId, req.validatedBody);
  return sendSuccess(res, data, 201);
}

async function update(req, res) {
  const data = await schedulesService.updateSchedule(req.db, req.validatedParams.id, req.validatedBody);
  return sendSuccess(res, data, 200);
}

async function activate(req, res) {
  const data = await schedulesService.activateSchedule(req.db, req.validatedParams.id);
  return sendSuccess(res, data, 200);
}

async function remove(req, res) {
  await schedulesService.deleteSchedule(req.db, req.validatedParams.id);
  return res.status(204).send();
}

module.exports = { list, create, update, activate, remove };
