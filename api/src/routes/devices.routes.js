const express = require('express');
const devicesController = require('../controllers/devices.controller');
const { asyncHandler } = require('../lib/async-handler');
const { authenticate } = require('../middlewares/authenticate');
const { requireSessionType } = require('../middlewares/authorize');
const { validate } = require('../middlewares/validate');
const { registerSchema, heartbeatSchema } = require('../schemas/devices.schemas');

function createDevicesRouter(env) {
  const router = express.Router();
  router.post('/register', authenticate(env), requireSessionType('desktop'), validate(registerSchema), asyncHandler(devicesController.register));
  router.patch('/heartbeat', authenticate(env), requireSessionType('desktop'), validate(heartbeatSchema), asyncHandler(devicesController.heartbeat));
  return router;
}

module.exports = { createDevicesRouter };
