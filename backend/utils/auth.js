const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'loglens_session';
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const JWT_ISSUER = 'loglens';
const JWT_AUDIENCE = 'loglens-app';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 bytes');
  }
  return secret;
}

function signSession(userId) {
  return jwt.sign({}, getJwtSecret(), {
    algorithm: 'HS256',
    subject: userId.toString(),
    expiresIn: SESSION_SECONDS,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

function verifySession(token) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

function sessionCookieAttributes() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
}

function setSessionCookie(response, userId) {
  response.cookie(COOKIE_NAME, signSession(userId), {
    ...sessionCookieAttributes(),
    maxAge: SESSION_SECONDS * 1000,
  });
}

function clearSessionCookie(response) {
  response.clearCookie(COOKIE_NAME, sessionCookieAttributes());
}

module.exports = {
  COOKIE_NAME,
  clearSessionCookie,
  getJwtSecret,
  signSession,
  setSessionCookie,
  verifySession,
};
