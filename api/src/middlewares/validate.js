const { validationError } = require('../lib/errors');

function validate(schema, source = 'body', target = 'validatedBody') {
  return function validateRequest(req, _res, next) {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        validationError(
          'Request validation failed',
          result.error.issues.map((issue) => ({
            field: issue.path.join('.') || 'body',
            message: issue.message
          }))
        )
      );
    }

    req[target] = result.data;
    return next();
  };
}

module.exports = { validate };
