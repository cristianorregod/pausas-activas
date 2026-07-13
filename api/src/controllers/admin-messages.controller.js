const messagesService = require('../services/admin-messages.service');
const { sendSuccess } = require('../lib/response');

async function list(req, res) {
  const result = await messagesService.listMessages(req.db, req.validatedQuery);
  return sendSuccess(res, result.data, 200, result.meta);
}

async function create(req, res) {
  const data = await messagesService.createMessage(req.db, req.validatedBody);
  return sendSuccess(res, data, 201);
}

async function update(req, res) {
  const data = await messagesService.updateMessage(req.db, req.validatedParams.id, req.validatedBody);
  return sendSuccess(res, data, 200);
}

async function remove(req, res) {
  await messagesService.deleteMessage(req.db, req.validatedParams.id);
  return res.status(204).send();
}

module.exports = { list, create, update, remove };
