const { z } = require('zod');
const { emailSchema } = require('./auth.schemas');

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

const uuidParamSchema = z.object({
  id: z.string().uuid()
});

const dailyTimeSchema = z.string().trim().regex(/^\d{1,2}:\d{2}$/, 'Time must match HH:mm').transform((value, context) => {
  const [hourPart, minutePart] = value.split(':');
  const hour = Number(hourPart);
  const minute = Number(minutePart);

  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Time must match HH:mm'
    });
    return z.NEVER;
  }

  return `${hourPart.padStart(2, '0')}:${minutePart}`;
});

const timesSchema = z.array(dailyTimeSchema).min(1, 'At least one time is required').superRefine((times, context) => {
  const seen = new Set();

  for (const time of times) {
    if (seen.has(time)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Times must be unique'
      });
      return;
    }

    seen.add(time);
  }
});

const scheduleBodyFields = {
  label: z.string().trim().min(1).max(100),
  durationSeconds: z.number().int().min(5).max(300),
  times: timesSchema
};

const createScheduleSchema = z.object(scheduleBodyFields);
const updateScheduleSchema = z.object(scheduleBodyFields).partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required'
);

const messageFields = {
  title: z.string().trim().min(1).max(120),
  content: z.string().trim().min(10).max(300),
  exercises: z.array(z.string().trim().min(1).max(200)),
  isActive: z.boolean().default(true)
};

const messagesQuerySchema = paginationQuerySchema.extend({
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional()
});

const createMessageSchema = z.object(messageFields);
const updateMessageSchema = z.object({
  title: messageFields.title.optional(),
  content: messageFields.content.optional(),
  exercises: messageFields.exercises.optional(),
  isActive: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0, 'At least one field is required');

const roleSchema = z.enum(['user', 'admin']);

const createUserSchema = z.object({
  username: z.string().trim().min(3).max(50).regex(/^[A-Za-z0-9_-]+$/),
  email: emailSchema,
  password: z.string().min(8).max(255),
  role: roleSchema.default('user')
});

const updateUserSchema = z.object({
  username: z.string().trim().min(3).max(50).regex(/^[A-Za-z0-9_-]+$/).optional(),
  email: emailSchema.optional(),
  role: roleSchema.optional(),
  isActive: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0, 'At least one field is required');

const devicesQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['active', 'inactive']).optional(),
  userId: z.string().uuid().optional()
});

const reportsQuerySchema = paginationQuerySchema.extend({
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  deviceId: z.string().uuid().optional(),
  userId: z.string().uuid().optional()
}).refine(
  (value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to),
  {
    message: 'from must be earlier than or equal to to',
    path: ['from']
  }
);

module.exports = {
  paginationQuerySchema,
  uuidParamSchema,
  createScheduleSchema,
  updateScheduleSchema,
  messagesQuerySchema,
  createMessageSchema,
  updateMessageSchema,
  createUserSchema,
  updateUserSchema,
  devicesQuerySchema,
  reportsQuerySchema
};
