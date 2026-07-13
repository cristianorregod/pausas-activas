const reminderLogsRepository = require('../repositories/reminder-logs.repository');
const devicesService = require('./devices.service');

async function createReminderLog(db, userId, payload) {
  await devicesService.assertOwnedDevice(db, userId, payload.deviceId);
  return reminderLogsRepository.create(db, {
    deviceId: payload.deviceId,
    messageId: payload.messageId,
    shownAt: new Date(payload.shownAt)
  });
}

module.exports = { createReminderLog };
