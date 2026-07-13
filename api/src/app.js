const express = require('express');
const cors = require('cors');
const { createApiRouter } = require('./routes');
const { errorHandler } = require('./middlewares/error-handler');
const { notFoundHandler } = require('./middlewares/not-found');

function createApp({ db, env }) {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use((req, _res, next) => {
    req.db = db;
    req.env = env;
    next();
  });

  app.use('/v1', createApiRouter(env));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
