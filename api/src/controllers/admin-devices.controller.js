const devicesService = require('../services/admin-devices.service');
const { sendSuccess } = require('../lib/response');

async function list(req, res) {
  const result = await devicesService.listDevices(req.db, req.validatedQuery);
  return sendSuccess(res, result.data, 200, result.meta);
}

module.exports = { list };
