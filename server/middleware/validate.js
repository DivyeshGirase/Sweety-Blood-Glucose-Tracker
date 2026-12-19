const { validationResult } = require('express-validator');
const { sendError } = require('../utils/response');

function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return sendError(res, {
    statusCode: 400,
    message: errors[0].message,
    errors,
  });
}

module.exports = { handleValidationErrors };
