const express = require('express');
const schedulesController = require('../controllers/admin-schedules.controller');
const messagesController = require('../controllers/admin-messages.controller');
const usersController = require('../controllers/admin-users.controller');
const devicesController = require('../controllers/admin-devices.controller');
const reportsController = require('../controllers/admin-reports.controller');
const { asyncHandler } = require('../lib/async-handler');
const { authenticate } = require('../middlewares/authenticate');
const { requireAdmin } = require('../middlewares/authorize');
const { validate } = require('../middlewares/validate');
const {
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
} = require('../schemas/admin.schemas');

function createAdminRouter(env) {
  const router = express.Router();

  router.use(authenticate(env), requireAdmin);

  router.get('/schedules', validate(paginationQuerySchema, 'query', 'validatedQuery'), asyncHandler(schedulesController.list));
  router.post('/schedules', validate(createScheduleSchema), asyncHandler(schedulesController.create));
  router.patch('/schedules/:id', validate(uuidParamSchema, 'params', 'validatedParams'), validate(updateScheduleSchema), asyncHandler(schedulesController.update));
  router.post('/schedules/:id/activate', validate(uuidParamSchema, 'params', 'validatedParams'), asyncHandler(schedulesController.activate));
  router.delete('/schedules/:id', validate(uuidParamSchema, 'params', 'validatedParams'), asyncHandler(schedulesController.remove));

  router.get('/messages', validate(messagesQuerySchema, 'query', 'validatedQuery'), asyncHandler(messagesController.list));
  router.post('/messages', validate(createMessageSchema), asyncHandler(messagesController.create));
  router.patch('/messages/:id', validate(uuidParamSchema, 'params', 'validatedParams'), validate(updateMessageSchema), asyncHandler(messagesController.update));
  router.delete('/messages/:id', validate(uuidParamSchema, 'params', 'validatedParams'), asyncHandler(messagesController.remove));

  router.get('/users', validate(paginationQuerySchema, 'query', 'validatedQuery'), asyncHandler(usersController.list));
  router.post('/users', validate(createUserSchema), asyncHandler(usersController.create));
  router.patch('/users/:id', validate(uuidParamSchema, 'params', 'validatedParams'), validate(updateUserSchema), asyncHandler(usersController.update));
  router.delete('/users/:id', validate(uuidParamSchema, 'params', 'validatedParams'), asyncHandler(usersController.remove));

  router.get('/devices', validate(devicesQuerySchema, 'query', 'validatedQuery'), asyncHandler(devicesController.list));
  router.get('/reports/reminders', validate(reportsQuerySchema, 'query', 'validatedQuery'), asyncHandler(reportsController.reminderReport));

  return router;
}

module.exports = { createAdminRouter };
