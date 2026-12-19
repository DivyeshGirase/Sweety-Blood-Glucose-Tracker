const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { getUserById } = require('../services/authService');
const { sendError } = require('../utils/response');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, {
        statusCode: 401,
        message: 'Authentication required. Please log in.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return sendError(res, {
        statusCode: 401,
        message: 'Authentication token is missing.',
      });
    }

    if (!env.JWT_SECRET) {
      return sendError(res, {
        statusCode: 500,
        message: 'Server authentication is not properly configured.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
      return sendError(res, {
        statusCode: 401,
        message: 'Invalid or expired authentication token.',
      });
    }

    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return sendError(res, {
        statusCode: 401,
        message: 'Invalid authentication token.',
      });
    }

    const user = await getUserById(userId);
    if (!user) {
      return sendError(res, {
        statusCode: 401,
        message: 'User account no longer exists.',
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { authenticate };
