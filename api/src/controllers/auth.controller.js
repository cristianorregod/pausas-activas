const authService = require('../services/auth.service');
const { sendSuccess } = require('../lib/response');

async function registerDevice(req, res) {
  const result = await authService.registerDevice(req.db, req.env, req.validatedBody);
  return sendSuccess(res, result.data, result.status);
}

async function login(req, res) {
  const data = await authService.login(req.db, req.env, req.validatedBody);
  return sendSuccess(res, data, 200);
}

async function refresh(req, res) {
  const data = await authService.refresh(req.db, req.env, req.validatedBody.refreshToken);
  return sendSuccess(res, data, 200);
}

async function logout(req, res) {
  await authService.logout(req.db, req.auth.sessionId);
  return res.status(204).send();
}

module.exports = { registerDevice, login, refresh, logout };
