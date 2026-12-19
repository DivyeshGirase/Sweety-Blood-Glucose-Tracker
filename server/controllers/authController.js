const authService = require('../services/authService');
const { sendSuccess } = require('../utils/response');

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const data = await authService.registerUser({ name, email, password });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Account registered successfully.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const data = await authService.loginUser({ email, password });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Logged in successfully.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res) {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'User profile fetched successfully.',
    data: {
      user: req.user,
    },
  });
}

module.exports = {
  register,
  login,
  getMe,
};
