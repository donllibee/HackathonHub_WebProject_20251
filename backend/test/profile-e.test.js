const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');
const User = require('../src/models/User');
const Hackathon = require('../src/models/Hackathon');
const Team = require('../src/models/Team');
const Registration = require('../src/models/Registration');
const Task = require('../src/models/Task');
const controller = require('../src/controllers/adminStatistics.controller');
const models = [User, Hackathon, Team, Registration, Task];
const fields = ['userCount', 'hackathonCount', 'visibleHackathonCount', 'archivedHackathonCount', 'teamCount', 'registrationRecordCount', 'taskCount'];
const filters = [{}, {}, { archived: false }, { archived: true }, {}, {}, {}];
const admin = { _id: '507f1f77bcf86cd799439011', name: 'Admin', role: 'admin', authVersion: 3 };
const member = { _id: '507f1f77bcf86cd799439012', name: 'Member', role: 'user', authVersion: 0 };
function response() { return { json(value) { this.value = value; } }; }

test('E03/E04 seven explicit counters run independently in parallel; exact filters and DTO (mock storage)', async () => {
  const originals = models.map(model => model.countDocuments);
  const calls = []; const pending = [];
  try {
    for (const model of models) model.countDocuments = filter => {
      calls.push({ model: model.modelName, filter });
      return new Promise(resolve => pending.push(resolve));
    };
    const res = response(); const work = controller.get({}, res);
    assert.equal(calls.length, 7); assert.equal(res.value, undefined);
    assert.deepEqual(calls.map(call => call.filter), filters);
    assert.deepEqual(calls.map(call => call.model), ['User', 'Hackathon', 'Hackathon', 'Hackathon', 'Team', 'Registration', 'Task']);
    const counts = [8, 12, 5, 6, 3, 9, 7]; // One legacy Hackathon without archived is total-only.
    pending.forEach((resolve, index) => resolve(counts[index])); await work;
    assert.deepEqual(res.value, { data: Object.fromEntries(fields.map((field, index) => [field, counts[index]])) });
    for (const value of Object.values(res.value.data)) assert.ok(Number.isSafeInteger(value) && value >= 0);
  } finally { models.forEach((model, index) => { model.countDocuments = originals[index]; }); }
});
test('E04 empty collections are zeros; a failed count rejects the whole response', async () => {
  const originals = models.map(model => model.countDocuments);
  try {
    for (const model of models) model.countDocuments = async () => 0;
    const res = response(); await controller.get({}, res);
    assert.deepEqual(res.value, { data: Object.fromEntries(fields.map(field => [field, 0])) });
    Task.countDocuments = async () => { throw new Error('internal database error'); };
    const failure = response(); await assert.rejects(controller.get({}, failure), /internal database error/);
    assert.equal(failure.value, undefined);
  } finally { models.forEach((model, index) => { model.countDocuments = originals[index]; }); }
});
test('E01/E02 router orders authentication/admin authorization before any statistics query', () => {
  const router = require('../src/routes/adminStatistics.routes');
  const { authenticate, requireAdmin } = require('../src/middleware/auth');
  assert.equal(router.stack[1].handle, authenticate); assert.equal(router.stack[2].handle, require('../src/middleware/onboarding')); assert.equal(router.stack[3].handle, requireAdmin);
  let header; router.stack[0].handle({}, { set: (...args) => { header = args; } }, () => {});
  assert.deepEqual(header, ['Cache-Control', 'no-store']);
});
test('E01–E04 actual app/HTTP/JWT checks with mocked model storage (not DB integration)', async () => {
  const originals = models.map(model => model.countDocuments); const originalFind = User.findById;
  const previousSecret = process.env.JWT_SECRET; process.env.JWT_SECRET = randomBytes(48).toString('hex');
  let server; let reads = 0; let failCount = false;
  try {
    User.findById = async id => String(id) === admin._id ? admin : String(id) === member._id ? member : null;
    for (const model of models) model.countDocuments = async () => { reads++; if (failCount) throw new Error('private database metadata'); return 2; };
    const app = require('../src/app')({ clientOrigin: 'http://client.test', authSecurityConfig: { trustProxy: false }, recoveryConfig: {} });
    server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/admin/statistics`;
    const token = (user, overrides = {}) => jwt.sign({ userId: user._id, authVersion: user.authVersion, ...overrides }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1m' });
    async function request(bearer, query = '') {
      const res = await fetch(base + query, { headers: bearer ? { Authorization: `Bearer ${bearer}`, role: 'admin' } : {} });
      return { status: res.status, cache: res.headers.get('cache-control'), value: await res.json() };
    }
    for (const bearer of [undefined, 'invalid', token(admin, { authVersion: 2 }), token(admin, { userId: '507f1f77bcf86cd799439099' })]) {
      const res = await request(bearer); assert.equal(res.status, 401); assert.equal(res.cache, 'no-store'); assert.deepEqual(Object.keys(res.value), ['message']);
    }
    // JWT/body/query/header role never replaces the current role from User storage.
    const userResponse = await request(token(member, { role: 'admin' }), '?role=admin');
    assert.equal(userResponse.status, 403); assert.equal(reads, 0);
    for (const query of ['?role=admin', '?userId=' + member._id, '?filter=all', '?a=1&a=2']) assert.equal((await request(token(admin), query)).status, 400);
    assert.equal(reads, 0);
    const route = require('../src/routes/adminStatistics.routes').stack.find(layer => layer.route).route.stack[0].handle;
    let bodyStatus; route({ query: {}, body: { role: 'admin' } }, { status(code) { bodyStatus = code; return this; }, json() {} }, () => assert.fail('GET body accepted'));
    assert.equal(bodyStatus, 400); assert.equal(reads, 0);
    const allowed = await request(token(admin, { role: 'user' }));
    assert.equal(allowed.status, 200); assert.equal(allowed.cache, 'no-store'); assert.equal(reads, 7);
    assert.deepEqual(allowed.value, { data: Object.fromEntries(fields.map(field => [field, 2])) });
    failCount = true; const failure = await request(token(admin));
    assert.equal(failure.status, 500); assert.deepEqual(failure.value, { message: 'Lỗi máy chủ.' });
    assert.equal(failure.cache, 'no-store');
  } finally {
    models.forEach((model, index) => { model.countDocuments = originals[index]; }); User.findById = originalFind;
    if (previousSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previousSecret;
    if (server) await new Promise(resolve => server.close(resolve));
  }
});
