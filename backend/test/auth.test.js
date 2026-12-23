const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-bytes';

const app = require('../app');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const { COOKIE_NAME } = require('../utils/auth');

const users = [];
let server;
let baseUrl;
let nextId = 1;

function request(path, options = {}, cookie = '') {
  const headers = {
    Origin: 'http://localhost:5173',
    ...options.headers,
  };
  if (cookie) headers.Cookie = cookie;
  return fetch(`${baseUrl}/api${path}`, { ...options, headers });
}

function readCookie(response) {
  return response.headers.get('set-cookie') || '';
}

before(async () => {
  User.create = async (data) => {
    if (users.some((user) => user.email === data.email)) {
      const error = new Error('duplicate key');
      error.code = 11000;
      throw error;
    }
    const user = {
      ...data,
      _id: String(nextId++).padStart(24, '0'),
    };
    users.push(user);
    return user;
  };
  User.findOne = (filter) => ({
    select: async () => users.find((user) => user.email === filter.email) || null,
  });
  User.findById = (id) => ({
    select: async () =>
      users.find((user) => user._id === String(id))
        ? { ...users.find((user) => user._id === String(id)) }
        : null,
  });

  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

test('signup hashes passwords, sets a protected persistent cookie, and exposes only safe user fields', async () => {
  const response = await request('/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '  Alex Example ',
      email: 'ALEX@example.test',
      password: 'a-safe-demo-password',
      role: 'TESTER',
    }),
  });

  assert.equal(response.status, 201);
  const result = await response.json();
  assert.deepEqual(result.data.user, {
    id: '000000000000000000000001',
    name: 'Alex Example',
    email: 'alex@example.test',
    role: 'TESTER',
  });
  assert.equal(Object.hasOwn(result.data.user, 'passwordHash'), false);
  assert.equal(await bcrypt.compare('a-safe-demo-password', users[0].passwordHash), true);

  const cookie = readCookie(response);
  assert.match(cookie, new RegExp(`^${COOKIE_NAME}=`));
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  assert.match(cookie, /Path=\//i);
  assert.match(cookie, /Max-Age=604800/i);
  assert.doesNotMatch(cookie, /a-safe-demo-password/);

  const sessionCookie = cookie.split(';')[0];
  const meResponse = await request('/auth/me', {}, sessionCookie);
  assert.equal(meResponse.status, 200);
  assert.equal((await meResponse.json()).data.user.email, 'alex@example.test');
});

test('signup validates role, password byte length, duplicate email, and request origin', async () => {
  const invalidRole = await request('/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Alex',
      email: 'alex@example.test',
      password: 'password123',
      role: 'ADMIN',
    }),
  });
  assert.equal(invalidRole.status, 400);

  const oversizedPassword = await request('/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Alex',
      email: 'alex@example.test',
      password: 'é'.repeat(37),
      role: 'TESTER',
    }),
  });
  assert.equal(oversizedPassword.status, 400);

  const duplicate = await request('/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Another Alex',
      email: 'alex@example.test',
      password: 'a-safe-demo-password',
      role: 'DEVELOPER',
    }),
  });
  assert.equal(duplicate.status, 409);

  const wrongOrigin = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: {
      Origin: 'https://attacker.example',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Intruder',
      email: 'intruder@example.test',
      password: 'password123',
      role: 'DEVELOPER',
    }),
  });
  assert.equal(wrongOrigin.status, 403);
});

test('login uses generic credential failures and logout clears the cookie', async () => {
  const badLogin = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alex@example.test', password: 'wrong-password' }),
  });
  assert.equal(badLogin.status, 401);
  const errorBody = await badLogin.json();
  assert.equal(errorBody.error.message, 'Email or password is incorrect');
  assert.doesNotMatch(JSON.stringify(errorBody), /alex@example\.test|passwordHash/);

  const goodLogin = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'ALEX@example.test', password: 'a-safe-demo-password' }),
  });
  assert.equal(goodLogin.status, 200);
  const cookie = readCookie(goodLogin).split(';')[0];

  const logout = await request('/auth/logout', { method: 'POST' }, cookie);
  assert.equal(logout.status, 200);
  const clearedCookie = readCookie(logout);
  assert.match(clearedCookie, /Expires=Thu, 01 Jan 1970/i);
  assert.doesNotMatch(clearedCookie, /Max-Age=604800/i);
});
