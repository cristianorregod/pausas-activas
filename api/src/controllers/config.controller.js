const configService = require('../services/config.service');
const { sendSuccess } = require('../lib/response');

async function getConfig(req, res) {
  const data = await configService.getConfig(req.db);
  return sendSuccess(res, data, 200);
}

module.exports = { getConfig };
