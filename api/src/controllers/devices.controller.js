const authService = require('../services/auth.service');
const devicesService = require('../services/devices.service');
const { sendSuccess } = require('../lib/response');

async function register(req, res) {
  const result = await authService.registerAuthenticatedDevice(req.db, req.auth.userId, req.validatedBody);
  return sendSuccess(res, result.data, result.status);
}

async function heartbeat(req, res) {
  const data = await devicesService.heartbeat(req.db, req.auth.userId, req.validatedBody);
  return sendSuccess(res, data, 200);
}

module.exports = { register, heartbeat };
