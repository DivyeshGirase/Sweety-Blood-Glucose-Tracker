const { env } = require('../config/env');
const { sendError } = require('../utils/response');

function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Invalid JSON body from express.json()
  if (err.type === 'entity.parse.failed') {
    return sendError(res, {
      statusCode: 400,
      message: 'Invalid JSON payload.',
    });
  }

  // Known operational application errors
  if (err.isOperational) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.details,
    });
  }

  // PostgreSQL error codes
  if (err.code === '23505') {
    return sendError(res, {
      statusCode: 409,
      message: 'A record with these details already exists.',
    });
  }

  if (err.code === '22P02') {
    return sendError(res, {
      statusCode: 400,
      message: 'Invalid input format.',
    });
  }

  if (err.code === '23514') {
    return sendError(res, {
      statusCode: 400,
      message: 'Input violates database validation rules.',
    });
  }

  if (err.code === '23503') {
    return sendError(res, {
      statusCode: 400,
      message: 'Referenced record does not exist.',
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return sendError(res, {
      statusCode: 401,
      message: 'Invalid or expired authentication token.',
    });
  }

  if (env.NODE_ENV !== 'test') {
    console.error('[ERROR]', err);
  }

  return sendError(res, {
    statusCode: 500,
    message: env.NODE_ENV === 'production' ? 'Something went wrong. Please try again later.' : err.message || 'Internal server error.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
