const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;

function getJwtSecret() {
  if (!env.JWT_SECRET) {
    throw new AppError('Server authentication is not properly configured.', 500);
  }
  return env.JWT_SECRET;
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    getJwtSecret(),
    {
      expiresIn: env.JWT_EXPIRES_IN,
    }
  );
}

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function registerUser({ name, email, password }) {
  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [
    normalizedEmail,
  ]);
  if (existing.rowCount > 0) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const result = await query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at, updated_at`,
      [normalizedName, normalizedEmail, hashedPassword]
    );

    const user = sanitizeUser(result.rows[0]);
    const token = signToken(user);
    return { user, token };
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError('An account with this email already exists.', 409);
    }
    throw err;
  }
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const result = await query(
    `SELECT id, name, email, password, created_at, updated_at
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [normalizedEmail]
  );

  if (result.rowCount === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const userRow = result.rows[0];
  const passwordMatches = await bcrypt.compare(password, userRow.password);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = sanitizeUser(userRow);
  const token = signToken(user);
  return { user, token };
}

async function getUserById(userId) {
  const result = await query(
    `SELECT id, name, email, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (result.rowCount === 0) {
    return null;
  }

  return sanitizeUser(result.rows[0]);
}

module.exports = {
  registerUser,
  loginUser,
  getUserById,
  signToken,
};
