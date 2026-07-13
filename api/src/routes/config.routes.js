const express = require('express');
const configController = require('../controllers/config.controller');
const { asyncHandler } = require('../lib/async-handler');
const { authenticate } = require('../middlewares/authenticate');
const { requireSessionType } = require('../middlewares/authorize');

function createConfigRouter(env) {
  const router = express.Router();
  router.get('/', authenticate(env), requireSessionType('desktop'), asyncHandler(configController.getConfig));
  return router;
}

module.exports = { createConfigRouter };
