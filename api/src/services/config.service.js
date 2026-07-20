const schedulesRepository = require('../repositories/schedules.repository');
const messagesRepository = require('../repositories/messages.repository');
const { notFound } = require('../lib/errors');

const DEFAULT_MESSAGE = {
  id: null,
  title: 'Pausa activa',
  exercises: [],
  content: 'Es momento de tomar una pausa activa.'
};

async function getConfig(db) {
  const schedule = await schedulesRepository.findActive(db);
  if (!schedule) {
    throw notFound('No active schedule found');
  }

  const messages = await messagesRepository.findActive(db);

  return {
    schedule: {
      id: schedule.id,
      durationSeconds: schedule.duration_seconds,
      label: schedule.label,
      times: schedule.times
    },
    messages: messages.length > 0 ? messages : [DEFAULT_MESSAGE]
  };
}

module.exports = { getConfig, DEFAULT_MESSAGE };
