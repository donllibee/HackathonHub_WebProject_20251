const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');
const User = require('../src/models/User');
const Registration = require('../src/models/Registration');
const Hackathon = require('../src/models/Hackathon');
const controller = require('../src/controllers/schedule.controller');

const owner = '507f1f77bcf86cd799439011';
const other = '507f1f77bcf86cd799439012';
const fields = '_id title archived registrationDeadline startDate endDate registrationUrl';
function chain(value, calls = {}) {
  return {
    select(value_) { calls.select = value_; return this; },
    sort(value_) { calls.sort = value_; return this; },
    async lean() { return value; },
  };
}
function response() {
  return { headers: {}, code: 200, set(key, value) { this.headers[key] = value; }, status(code) { this.code = code; return this; }, json(value) { this.value = value; return this; } };
}

test('Schedule returns only the caller registrations as calendar DTO, skips dangling refs and sorts by startDate/_id', async () => {
  const originals = [Registration.find, Hackathon.find];
  const calls = {};
  const registrations = [
    { _id: 'r1', hackathonId: 'h1', status: 'saved' },
    { _id: 'r2', hackathonId: 'h2', status: 'registered' },
    { _id: 'r3', hackathonId: 'missing', status: 'preparing' },
    { _id: 'r4', hackathonId: 'h3', status: 'preparing' },
  ];
  const hackathons = [
    { _id: 'h1', title: 'Later', archived: false, registrationDeadline: '2026-12-20T03:00:00.000Z', startDate: '2027-02-01T02:00:00.000Z', endDate: null, registrationUrl: 'https://example.test/h1' },
    { _id: 'h2', title: 'Earlier B', archived: true, registrationDeadline: '2026-12-10T03:00:00.000Z', startDate: '2027-01-05T02:00:00.000Z', endDate: '2027-01-06T02:00:00.000Z', registrationUrl: 'https://example.test/h2' },
    { _id: 'h3', title: 'Earlier A', archived: false, registrationDeadline: '2026-12-11T03:00:00.000Z', startDate: '2027-01-05T02:00:00.000Z', endDate: '2027-01-07T02:00:00.000Z', registrationUrl: 'https://example.test/h3' },
  ];
  try {
    Registration.find = filter => {
      assert.deepEqual(filter, { userId: owner });
      return chain(registrations, calls);
    };
    Hackathon.find = filter => {
      assert.equal(filter._id.$in.length, 4);
      return chain(hackathons, calls);
    };
    const res = response();
    await controller.get({ user: { _id: owner, role: 'admin' } }, res);
    assert.equal(res.headers['Cache-Control'], 'no-store');
    assert.equal(calls.select, fields);
    assert.ok(calls.sort);
    assert.deepEqual(res.value.data.map(item => [item.registrationId, item.status, item.hackathon._id, item.hackathon.endDate]),
      [['r2', 'registered', 'h2', '2027-01-06T02:00:00.000Z'], ['r4', 'preparing', 'h3', '2027-01-07T02:00:00.000Z'], ['r1', 'saved', 'h1', null]]);
    for (const item of res.value.data) assert.deepEqual(Object.keys(item), ['registrationId', 'status', 'hackathon']);
    for (const key of ['_id', 'title', 'archived', 'registrationDeadline', 'startDate', 'endDate', 'registrationUrl']) assert.ok(key in res.value.data[0].hackathon);
  } finally { [Registration.find, Hackathon.find] = originals; }
});

test('Schedule skips the Hackathon query when the user tracks nothing', async () => {
  const originals = [Registration.find, Hackathon.find];
  try {
    Registration.find = filter => { assert.deepEqual(filter, { userId: owner }); return chain([]); };
    Hackathon.find = () => assert.fail('unexpected Hackathon query');
    const res = response();
    await controller.get({ user: { _id: owner } }, res);
    assert.deepEqual(res.value, { data: [] });
    assert.equal(res.headers['Cache-Control'], 'no-store');
  } finally { [Registration.find, Hackathon.find] = originals; }
});

test('Schedule router sets no-store, authenticates, requires onboarding and rejects query/body', () => {
  const router = require('../src/routes/schedule.routes');
  const { authenticate } = require('../src/middleware/auth');
  const onboarding = require('../src/middleware/onboarding');
  let cache; router.stack[0].handle({}, { set: (key, value) => { cache = [key, value]; } }, () => {});
  assert.deepEqual(cache, ['Cache-Control', 'no-store']);
  assert.equal(router.stack[1].handle, authenticate);
  assert.equal(router.stack[2].handle, onboarding);
  const guard = router.stack.find(layer => layer.route).route.stack[0].handle;
  let res = response();
  guard({ query: { month: '12' }, body: undefined }, res, () => assert.fail('query accepted'));
  assert.equal(res.code, 400);
  res = response();
  guard({ query: {}, body: { extra: true } }, res, () => assert.fail('body accepted'));
  assert.equal(res.code, 400);
  let next = false; res = response();
  guard({ query: {}, body: undefined }, res, () => { next = true; });
  assert.ok(next);
});

test('Schedule HTTP contract: guest 401, incomplete onboarding 403, owner-only 200 with no-store (mock storage)', async () => {
  const originals = [User.findById, Registration.find, Hackathon.find];
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  let server;
  try {
    const user = { _id: owner, name: 'Owner', role: 'user', authVersion: 0, onboardingCompleted: true };
    const incomplete = { _id: other, name: 'Other', role: 'user', authVersion: 0, onboardingCompleted: false };
    User.findById = id => {
      const record = String(id) === owner ? user : String(id) === other ? incomplete : null;
      return { select() { return this; }, async lean() { return record; }, then(resolve, reject) { return Promise.resolve(record).then(resolve, reject); } };
    };
    const registrations = [{ _id: 'r1', hackathonId: 'h1', status: 'saved' }];
    Registration.find = filter => {
      assert.deepEqual(filter, { userId: owner });
      return chain(registrations);
    };
    Hackathon.find = filter => {
      assert.equal(filter._id.$in[0], 'h1');
      return chain([{ _id: 'h1', title: 'AI Challenge', archived: false, registrationDeadline: '2026-12-20T03:00:00.000Z', startDate: '2027-02-01T02:00:00.000Z', endDate: null, registrationUrl: 'https://example.test/h1' }]);
    };
    const app = require('../src/app')({ clientOrigin: 'http://client.test', authSecurityConfig: { trustProxy: false }, recoveryConfig: null, emailChangeConfig: null });
    server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/schedule`;
    const token = (record, overrides = {}) => jwt.sign({ userId: record._id, authVersion: record.authVersion, ...overrides }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1m' });
    async function request(path = '', bearer, init = {}) {
      const res = await fetch(base + path, { ...init, headers: { ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}), ...(init.headers || {}) } });
      return { status: res.status, cache: res.headers.get('cache-control'), value: await res.json() };
    }
    for (const bearer of [undefined, 'invalid', token(user, { authVersion: 4 })]) {
      const result = await request('', bearer);
      assert.equal(result.status, 401);
      assert.equal(result.cache, 'no-store');
    }
    const blocked = await request('', token(incomplete));
    assert.equal(blocked.status, 403);
    assert.equal(blocked.value.code, 'ONBOARDING_REQUIRED');
    const badQuery = await request('?month=12', token(user));
    assert.equal(badQuery.status, 400);
    assert.equal(badQuery.value.message, 'Request không hợp lệ.');
    const ok = await request('', token(user, { role: 'admin' }));
    assert.equal(ok.status, 200);
    assert.equal(ok.cache, 'no-store');
    assert.equal(ok.value.data.length, 1);
    assert.equal(ok.value.data[0].registrationId, 'r1');
    assert.equal(ok.value.data[0].hackathon.title, 'AI Challenge');
    assert.equal(ok.value.data[0].hackathon.endDate, null);
  } finally {
    [User.findById, Registration.find, Hackathon.find] = originals;
    if (previousSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previousSecret;
    if (server) await new Promise(resolve => server.close(resolve));
  }
});
