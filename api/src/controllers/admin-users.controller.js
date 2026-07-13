const usersService = require('../services/admin-users.service');
const { sendSuccess } = require('../lib/response');

async function list(req, res) {
  const result = await usersService.listUsers(req.db, req.validatedQuery);
  return sendSuccess(res, result.data, 200, result.meta);
}

async function create(req, res) {
  const data = await usersService.createUser(req.db, req.validatedBody);
  return sendSuccess(res, data, 201);
}

async function update(req, res) {
  const data = await usersService.updateUser(req.db, req.auth.userId, req.validatedParams.id, req.validatedBody);
  return sendSuccess(res, data, 200);
}

async function remove(req, res) {
  await usersService.deleteUser(req.db, req.auth.userId, req.validatedParams.id);
  return res.status(204).send();
}

module.exports = { list, create, update, remove };
