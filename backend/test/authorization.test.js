const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-bytes';

const app = require('../app');
const ErrorReport = require('../models/ErrorReport');
const ErrorRelation = require('../models/ErrorRelation');
const User = require('../models/User');
const { COOKIE_NAME, signSession } = require('../utils/auth');

const reportId = '123456789012345678901234';
const relatedId = 'abcdefabcdefabcdefabcdef';
const users = {
  TESTER: { _id: 'tester-id', name: 'Test Tester', email: 'tester@example.test', role: 'TESTER' },
  DEVELOPER: { _id: 'developer-id', name: 'Test Developer', email: 'developer@example.test', role: 'DEVELOPER' },
};
const report = {
  _id: reportId,
  title: 'Test report',
  description: 'Report details',
  application: 'demo',
  severity: 'medium',
  status: 'open',
  occurredAt: new Date(),
  debuggingNotes: [],
  normalizedTokens: [],
};
let server;
let baseUrl;

function request(path, { role, ...options } = {}) {
  const headers = {
    Origin: 'http://localhost:5173',
    ...options.headers,
  };
  if (role) headers.Cookie = `${COOKIE_NAME}=${signSession(users[role]._id)}`;
  return fetch(`${baseUrl}/api${path}`, { ...options, headers });
}

function emptyQuery(value) {
  return {
    sort() { return this; },
    skip() { return this; },
    limit() { return this; },
    select() { return this; },
    lean: async () => value,
  };
}

before(async () => {
  User.findById = (id) => ({
    select: async () => Object.values(users).find((user) => user._id === String(id)) || null,
  });
  ErrorReport.countDocuments = async () => 0;
  ErrorReport.find = () => emptyQuery([]);
  ErrorReport.create = async (data) => ({ ...report, ...data, _id: reportId });
  ErrorReport.findById = () => ({ lean: async () => report });
  ErrorReport.findByIdAndUpdate = async (_id, update) => ({
    ...report,
    ...(update.$set || {}),
    debuggingNotes: update.$push
      ? [...report.debuggingNotes, update.$push.debuggingNotes]
      : report.debuggingNotes,
  });
  ErrorReport.exists = async () => true;
  ErrorRelation.find = () => emptyQuery([]);
  ErrorRelation.findOneAndUpdate = async (_filter, update) => update.$setOnInsert;
  ErrorRelation.findOne = async () => null;

  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

test('every error API rejects requests without an authenticated session', async () => {
  const routes = [
    ['/errors/dashboard/summary', 'GET'],
    ['/errors', 'GET'],
    ['/errors', 'POST'],
    [`/errors/${reportId}`, 'GET'],
    [`/errors/${reportId}/status`, 'PATCH'],
    [`/errors/${reportId}/reproduction`, 'PATCH'],
    [`/errors/${reportId}/notes`, 'POST'],
    [`/errors/${reportId}/similar`, 'GET'],
    [`/errors/${reportId}/related/${relatedId}/confirm`, 'POST'],
  ];

  for (const [path, method] of routes) {
    const response = await request(path, {
      method,
      headers: { ...(method !== 'GET' ? { 'Content-Type': 'application/json' } : {}) },
      body: method !== 'GET' ? '{}' : undefined,
    });
    assert.equal(response.status, 401, `${method} ${path} should require a session`);
  }
});

test('testers and developers are limited to their assigned server-side actions', async () => {
  const publicReads = [
    ['/errors/dashboard/summary', 'GET'],
    ['/errors', 'GET'],
    [`/errors/${reportId}`, 'GET'],
  ];
  for (const role of ['TESTER', 'DEVELOPER']) {
    for (const [path, method] of publicReads) {
      const response = await request(path, { role, method });
      assert.equal(response.status, 200, `${role} should be able to ${method} ${path}`);
    }
  }

  const testerAllowed = [
    ['/errors', 'POST', { title: 'Issue', description: 'Details', application: 'demo' }],
    [`/errors/${reportId}/reproduction`, 'PATCH', { reproductionSteps: 'Open the page' }],
  ];
  for (const [path, method, body] of testerAllowed) {
    const response = await request(path, {
      role: 'TESTER',
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.ok([200, 201].includes(response.status), `TESTER should be allowed ${method} ${path}`);
  }

  const developerAllowed = [
    [`/errors/${reportId}/status`, 'PATCH', { status: 'resolved' }],
    [`/errors/${reportId}/notes`, 'POST', { body: 'Investigated' }],
    [`/errors/${reportId}/similar`, 'GET'],
    [`/errors/${reportId}/related/${relatedId}/confirm`, 'POST'],
  ];
  for (const [path, method, body] of developerAllowed) {
    const response = await request(path, {
      role: 'DEVELOPER',
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    assert.ok([200, 201].includes(response.status), `DEVELOPER should be allowed ${method} ${path}`);
  }

  const testerForbidden = [
    [`/errors/${reportId}/status`, 'PATCH', { status: 'resolved' }],
    [`/errors/${reportId}/notes`, 'POST', { body: 'Not allowed' }],
    [`/errors/${reportId}/similar`, 'GET'],
    [`/errors/${reportId}/related/${relatedId}/confirm`, 'POST'],
  ];
  for (const [path, method, body] of testerForbidden) {
    const response = await request(path, {
      role: 'TESTER',
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    assert.equal(response.status, 403, `TESTER should be denied ${method} ${path}`);
  }

  const developerForbidden = [
    ['/errors', 'POST', { title: 'Issue', description: 'Details', application: 'demo' }],
    [`/errors/${reportId}/reproduction`, 'PATCH', { reproductionSteps: 'Not allowed' }],
  ];
  for (const [path, method, body] of developerForbidden) {
    const response = await request(path, {
      role: 'DEVELOPER',
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, 403, `DEVELOPER should be denied ${method} ${path}`);
  }
});

test('state-changing requests reject untrusted origins', async () => {
  const response = await fetch(`${baseUrl}/api/errors`, {
    method: 'POST',
    headers: {
      Origin: 'https://attacker.example',
      Cookie: `${COOKIE_NAME}=${signSession(users.TESTER._id)}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  assert.equal(response.status, 403);
});
