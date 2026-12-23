const bcrypt = require('bcrypt');
const User = require('../models/User');
const { clearSessionCookie, setSessionCookie } = require('../utils/auth');

const BCRYPT_ROUNDS = 12;
const MAX_PASSWORD_BYTES = 72;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVALID_CREDENTIALS = {
  error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect' },
};

function safeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function invalidInput(response, message) {
  return response.status(400).json({
    error: { code: 'VALIDATION_ERROR', message },
  });
}

async function signup(request, response) {
  const { name, email, password, role } = request.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanName || cleanName.length > 100) {
    return invalidInput(response, 'Name must contain 1 to 100 characters');
  }
  if (!cleanEmail || cleanEmail.length > 254 || !EMAIL_PATTERN.test(cleanEmail)) {
    return invalidInput(response, 'Enter a valid email address');
  }
  if (typeof password !== 'string' || password.length < 8) {
    return invalidInput(response, 'Password must be at least 8 characters long');
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    return invalidInput(response, 'Password cannot exceed 72 UTF-8 bytes');
  }
  if (!['TESTER', 'DEVELOPER'].includes(role)) {
    return invalidInput(response, 'Choose TESTER or DEVELOPER as your role');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  let user;
  try {
    user = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role,
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        error: { code: 'EMAIL_IN_USE', message: 'An account with that email already exists' },
      });
    }
    if (error.name === 'ValidationError') {
      return invalidInput(response, 'Account details are not valid');
    }
    throw error;
  }

  setSessionCookie(response, user._id);
  return response.status(201).json({ data: { user: safeUser(user) } });
}

async function login(request, response) {
  const { email, password } = request.body || {};
  if (
    typeof email !== 'string' ||
    !EMAIL_PATTERN.test(email.trim()) ||
    typeof password !== 'string' ||
    Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES
  ) {
    return response.status(401).json(INVALID_CREDENTIALS);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select('+passwordHash _id name email role');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return response.status(401).json(INVALID_CREDENTIALS);
  }

  setSessionCookie(response, user._id);
  return response.json({ data: { user: safeUser(user) } });
}

function logout(_request, response) {
  clearSessionCookie(response);
  return response.json({ data: { loggedOut: true } });
}

function currentUser(request, response) {
  return response.json({ data: { user: safeUser(request.user) } });
}

module.exports = { currentUser, login, logout, safeUser, signup };
