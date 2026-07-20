const messagesRepository = require('../repositories/messages.repository');
const { buildPaginationMeta, getPagination } = require('../lib/pagination');
const { notFound } = require('../lib/errors');

function serializeMessage(message) {
  return {
    id: message.id,
    title: message.title,
    content: message.content,
    exercises: message.exercises,
    isActive: message.is_active,
    createdAt: message.created_at,
    updatedAt: message.updated_at
  };
}

async function listMessages(db, query) {
  const pagination = getPagination(query);
  const result = await messagesRepository.list(db, {
    isActive: query.isActive,
    ...pagination
  });

  return {
    data: result.items.map(serializeMessage),
    meta: buildPaginationMeta({
      page: pagination.page,
      limit: pagination.limit,
      total: result.total
    })
  };
}

async function createMessage(db, payload) {
  const message = await messagesRepository.create(db, {
    title: payload.title,
    content: payload.content,
    exercises: payload.exercises,
    isActive: payload.isActive
  });
  return serializeMessage(message);
}

async function updateMessage(db, id, payload) {
  const existing = await messagesRepository.findById(db, id);
  if (!existing) {
    throw notFound('Message not found');
  }

  const updated = await messagesRepository.update(db, id, payload);
  return serializeMessage(updated);
}

async function deleteMessage(db, id) {
  const existing = await messagesRepository.findById(db, id);
  if (!existing) {
    throw notFound('Message not found');
  }

  await messagesRepository.deleteById(db, id);
}

module.exports = {
  listMessages,
  createMessage,
  updateMessage,
  deleteMessage
};
