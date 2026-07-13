const express = require('express');
const authController = require('../controllers/auth.controller');
const { asyncHandler } = require('../lib/async-handler');
const { validate } = require('../middlewares/validate');
const { authenticate } = require('../middlewares/authenticate');
const { loginSchema, registerDeviceSchema, refreshSchema } = require('../schemas/auth.schemas');

function createAuthRouter(env) {
  const router = express.Router();

  router.post('/register-device', validate(registerDeviceSchema), asyncHandler(authController.registerDevice));
  router.post('/login', validate(loginSchema), asyncHandler(authController.login));
  router.post('/refresh', validate(refreshSchema), asyncHandler(authController.refresh));
  router.post('/logout', authenticate(env), asyncHandler(authController.logout));

  return router;
}

module.exports = { createAuthRouter };
