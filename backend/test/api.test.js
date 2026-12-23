const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-bytes';
const app = require('../app');
const ErrorReport = require('../models/ErrorReport');
const ErrorRelation = require('../models/ErrorRelation');
const User = require('../models/User');
const { COOKIE_NAME, signSession } = require('../utils/auth');
const { normalizeTokens } = require('../utils/textSimilarity');

const reports = [];
const relations = [];
let server;
let baseUrl;
let nextId = 1;
const testUsers = {
  TESTER: { _id: 'tester-user', name: 'Test Tester', email: 'tester@example.test', role: 'TESTER' },
  DEVELOPER: { _id: 'developer-user', name: 'Test Developer', email: 'developer@example.test', role: 'DEVELOPER' },
};

function apiFetch(url, options = {}, role = 'TESTER') {
  const headers = {
    Origin: 'http://localhost:5173',
    Cookie: `${COOKIE_NAME}=${signSession(testUsers[role]._id)}`,
    ...options.headers,
  };
  return fetch(url, { ...options, headers });
}

function matchesFilter(report, filter) {
  for (const [field, value] of Object.entries(filter)) {
    if (field === '$or') {
      if (!value.some((condition) =>
        Object.entries(condition).some(([searchField, expression]) =>
          expression.test(report[searchField] || ''),
        ),
      )) return false;
    } else if (field === '_id' && typeof value === 'object') {
      if (value.$ne && report._id === String(value.$ne)) return false;
      if (value.$nin?.some((id) => report._id === String(id))) return false;
      if (value.$in && !value.$in.some((id) => report._id === String(id))) return false;
    } else if (field === 'normalizedTokens' && value.$in) {
      if (!report.normalizedTokens.some((token) => value.$in.includes(token))) return false;
    } else if (field === 'errorIds') {
      const expected = Array.isArray(value) ? value.map(String) : [String(value)];
      const actual = (report.errorIds || []).map(String);
      if (!expected.every((id) => actual.includes(id))) return false;
    } else if (report[field] !== value) {
      return false;
    }
  }
  return true;
}

function queryFor(rows) {
  let result = rows;
  const query = {
    sort(sortOptions) {
      const [field, direction] = Object.entries(sortOptions)[0];
      result = [...result].sort((left, right) => {
        const comparison = String(left[field] ?? '').localeCompare(String(right[field] ?? ''));
        return comparison * direction;
      });
      return query;
    },
    skip(count) {
      result = result.slice(count);
      return query;
    },
    limit(count) {
      result = result.slice(0, count);
      return query;
    },
    select(fields) {
      query.fields = fields;
      return query;
    },
    lean() {
      return Promise.resolve(result);
    },
  };
  return query;
}

before(async () => {
  User.findById = (id) => ({
    select: async () => Object.values(testUsers).find((user) => user._id === String(id)) || null,
  });

  ErrorReport.create = async (data) => {
    const now = new Date();
    const report = {
      ...data,
      _id: String(nextId++).padStart(24, '0'),
      status: 'open',
      debuggingNotes: [],
      normalizedTokens: normalizeTokens(`${data.title} ${data.description}`),
      createdAt: now,
      updatedAt: now,
      occurredAt: data.occurredAt || now,
    };
    reports.push(report);
    return report;
  };
  ErrorReport.countDocuments = async (filter = {}) =>
    reports.filter((report) => matchesFilter(report, filter)).length;
  ErrorReport.find = (filter = {}) =>
    queryFor(reports.filter((report) => matchesFilter(report, filter)));
  ErrorReport.findById = (id) => ({
    lean: async () => reports.find((report) => report._id === String(id)) || null,
  });
  ErrorReport.findByIdAndUpdate = async (id, update) => {
    const report = reports.find((item) => item._id === String(id));
    if (!report) return null;
    if (update.$set) Object.assign(report, update.$set);
    if (update.$push?.debuggingNotes) {
      report.debuggingNotes.push({
        ...update.$push.debuggingNotes,
        _id: String(report.debuggingNotes.length + 1),
        createdAt: new Date(),
      });
    }
    return report;
  };
  ErrorReport.exists = async ({ _id }) => reports.some((report) => report._id === String(_id));

  ErrorRelation.find = (filter) =>
    queryFor(relations.filter((relation) => matchesFilter(relation, filter)));
  ErrorRelation.findOneAndUpdate = async (filter, update) => {
    const existing = relations.find((relation) =>
      relation.pairKey === filter.pairKey,
    );
    if (existing) return existing;
    const relation = {
      ...update.$setOnInsert,
      confirmedAt: new Date(),
    };
    relations.push(relation);
    return relation;
  };
  ErrorRelation.findOne = async (filter) =>
    relations.find((relation) => relation.pairKey === filter.pairKey);

  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

test('manual reports, dashboard, filters, status, notes, suggestions, and confirmed relationships work', async () => {
  const firstResponse = await apiFetch(`${baseUrl}/errors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Database connection timeout',
      description: 'Request fails while database connection times out',
      application: 'billing',
      module: 'invoices',
      severity: 'critical',
      stackTrace: 'Error: timeout',
    }),
  });
  assert.equal(firstResponse.status, 201);
  const first = (await firstResponse.json()).data;

  const secondResponse = await apiFetch(`${baseUrl}/errors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Database connection timeout',
      description: 'Request fails while database connection times out',
      application: 'billing',
      severity: 'high',
    }),
  });
  const second = (await secondResponse.json()).data;

  const thirdResponse = await apiFetch(`${baseUrl}/errors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Database connection timeout',
      description: 'Request fails while database connection times out',
      application: 'reporting',
      severity: 'medium',
    }),
  });
  const third = (await thirdResponse.json()).data;

  const summary = await (await apiFetch(`${baseUrl}/errors/dashboard/summary`)).json();
  assert.deepEqual(summary.data, {
    total: 3,
    open: 3,
    inProgress: 0,
    resolved: 0,
    critical: 1,
  });

  const filtered = await apiFetch(`${baseUrl}/errors?q=database&application=billing&severity=critical`);
  assert.equal((await filtered.json()).data.length, 1);

  const statusResponse = await apiFetch(`${baseUrl}/errors/${first._id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'in_progress' }),
  }, 'DEVELOPER');
  assert.equal((await statusResponse.json()).data.status, 'in_progress');

  const noteResponse = await apiFetch(`${baseUrl}/errors/${first._id}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: 'Reproduced after a slow database response.' }),
  }, 'DEVELOPER');
  assert.match((await noteResponse.json()).data.body, /Reproduced/);

  const suggestionsResponse = await apiFetch(`${baseUrl}/errors/${first._id}/similar`, {}, 'DEVELOPER');
  assert.ok((await suggestionsResponse.json()).data.some((item) => item.report._id === second._id));

  const confirmResponse = await apiFetch(
    `${baseUrl}/errors/${first._id}/related/${second._id}/confirm`,
    { method: 'POST' },
    'DEVELOPER',
  );
  assert.equal(confirmResponse.status, 201);

  const secondRelationResponse = await apiFetch(
    `${baseUrl}/errors/${first._id}/related/${third._id}/confirm`,
    { method: 'POST' },
    'DEVELOPER',
  );
  assert.equal(secondRelationResponse.status, 201);
  const detail = await (await apiFetch(`${baseUrl}/errors/${first._id}`, {}, 'DEVELOPER')).json();
  assert.deepEqual(
    detail.data.relatedErrors.map((related) => related._id).sort(),
    [second._id, third._id].sort(),
  );

  const afterConfirmation = await (await apiFetch(`${baseUrl}/errors/${first._id}/similar`, {}, 'DEVELOPER')).json();
  assert.equal(afterConfirmation.data.length, 0);
  assert.equal(reports.length, 3);
});

test('invalid status and missing report return client errors', async () => {
  const invalid = await apiFetch(`${baseUrl}/errors/${'9'.repeat(24)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'closed' }),
  }, 'DEVELOPER');
  assert.equal(invalid.status, 400);

  const missing = await apiFetch(`${baseUrl}/errors/${'8'.repeat(24)}`, {}, 'DEVELOPER');
  assert.equal(missing.status, 404);
});
