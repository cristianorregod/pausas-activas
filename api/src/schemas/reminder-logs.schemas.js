const { z } = require('zod');
const { deviceIdSchema } = require('./devices.schemas');

const createReminderLogSchema = z.object({
  deviceId: deviceIdSchema,
  messageId: z.string().uuid().nullable(),
  shownAt: z.string().datetime({ offset: true })
});

module.exports = { createReminderLogSchema };
