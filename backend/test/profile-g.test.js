const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Hackathon = require('../src/models/Hackathon');
const Bucket = require('../src/models/AuthRateLimit');
const { completed, validateRequired } = require('../src/utils/onboarding');
const { ownerDto, validatePatch } = require('../src/utils/profile');
const { publicUser, tokenFor } = require('../src/utils/auth');
const controller = require('../src/controllers/onboarding.controller');
const owner = '507f1f77bcf86cd799439011'; const target = '507f1f77bcf86cd799439012';
const base = () => ({ _id: owner, name: 'A', email: 'owner@example.test', role: 'user', onboardingCompleted: false, profileRevision: 3,
  profile: { headline: 'H', organization: 'O', bio: 'B', preferredRole: 'frontend', experienceLevel: 'beginner', skills: ['JS'] }, privacy: { visibility: 'private', showEmail: false, showActivity: false, showSocialLinks: false }, authVersion: 2, loginStateVersion: 8 });
function query(value) { return { select() { return this; }, session() { return Promise.resolve(value); }, async lean() { return value; }, then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); } }; }
function response() { return { code: 200, status(code) { this.code = code; return this; }, json(value) { this.value = value; return this; } }; }
test('G-T01 normalized explicit false vs legacy hydrated/lean/Admin; no harmful schema default', () => {
  for (const record of [{}, { role: 'admin' }, { onboardingCompleted: true }]) {
    assert.equal(completed(record), true); assert.equal(completed(new User(record)), true); assert.equal(publicUser(record).onboardingCompleted, true); assert.equal(ownerDto(record).onboardingCompleted, true);
  }
  assert.equal(completed(new User({ onboardingCompleted: false })), false); assert.equal(completed({ onboardingCompleted: false }), false);
  assert.equal(User.schema.path('onboardingCompleted').defaultValue, undefined);
});
test('G-T01 register initializes false and returns authenticated identity; client cannot set state/role (mock create)', async () => {
  const original = User.create; const secret = process.env.JWT_SECRET; process.env.JWT_SECRET = randomBytes(48).toString('hex');
  try {
    User.create = async value => { assert.equal(value.onboardingCompleted, false); assert.equal(value.role, 'user'); assert.ok(value.passwordHash); return { _id: owner, ...value }; };
    const res = response(); await require('../src/controllers/auth.controller').register({ body: { name: 'A', email: ' NEW@example.test ', password: 'Valid-pass9!' } }, res);
    assert.equal(res.code, 201); assert.equal(res.value.data.user.onboardingCompleted, false); assert.equal(typeof res.value.data.token, 'string'); assert.equal(res.value.data.user.passwordHash, undefined);
    await assert.rejects(require('../src/controllers/auth.controller').register({ body: { name: 'A', email: 'new@example.test', password: 'Valid-pass9!', onboardingCompleted: true } }, response()), { status: 400 });
  } finally { User.create = original; if (secret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = secret; }
});
test('G-T02 persisted required validation reuses existing bounds/enums/defaults, no100% or extra min length', () => {
  assert.doesNotThrow(() => validateRequired(base()));
  for (const key of ['headline', 'organization', 'bio', 'preferredRole', 'experienceLevel']) assert.throws(() => validateRequired({ ...base(), profile: { ...base().profile, [key]: ' ' } }), { status: 400 });
  for (const profile of [{ skills: [] }, { skills: [' '] }, { avatarColor: 'wrong' }, { socialLinks: { github: 'javascript:bad' } }, { bio: 'a'.repeat(2001) }, { experienceLevel: 'expert' }]) assert.throws(() => validateRequired({ ...base(), profile: { ...base().profile, ...profile } }), { status: 400 });
  assert.throws(() => validateRequired({ ...base(), privacy: { visibility: 'public' } }), { status: 400 });
  assert.throws(() => validatePatch({ revision: 3, onboardingCompleted: true }), { status: 400 });
  assert.throws(() => validatePatch({ revision: 3, profile: { onboardingCompleted: true } }), { status: 400 });
});
test('G-T05 completion is owner-bound revision CAS; only flag/revision change; idempotent despite later optional profile clearing (mock)', async () => {
  const originals = [User.findById, User.findOneAndUpdate]; let record = base(); const before = structuredClone(record);
  try {
    User.findById = id => { assert.equal(id, owner); return query(record); };
    User.findOneAndUpdate = (filter, update, options) => {
      assert.deepEqual(filter, { _id: owner, onboardingCompleted: false, profileRevision: 3 });
      assert.deepEqual(update, { $set: { onboardingCompleted: true }, $inc: { profileRevision: 1 } }); assert.equal(options.returnDocument, 'after');
      record = { ...record, onboardingCompleted: true, profileRevision: 4 }; return query(record);
    };
    for (const body of [null, {}, { revision: -1 }, { revision: '3' }, { revision: 3, userId: target }, { revision: 3, onboardingCompleted: true }]) {
      const res = response(); try { await controller.complete({ body, user: { _id: owner } }, res); assert.equal(res.code, 400); } catch (error) { assert.equal(error.status, 400); }
    }
    let res = response(); await controller.complete({ body: { revision: 2 }, user: { _id: owner } }, res); assert.equal(res.code, 409);
    res = response(); await controller.complete({ body: { revision: 3 }, user: { _id: owner } }, res); assert.equal(res.value.data.onboardingCompleted, true); assert.equal(res.value.data.revision, 4);
    for (const key of ['profile', 'privacy', 'authVersion', 'loginStateVersion', 'role', '_id']) assert.deepEqual(record[key], before[key]);
    record.profile.bio = ''; User.findOneAndUpdate = () => assert.fail('already completed must not update');
    res = response(); await controller.complete({ body: { revision: 3 }, user: { _id: owner } }, res); assert.equal(res.value.data.onboardingCompleted, true);
  } finally { [User.findById, User.findOneAndUpdate] = originals; }
});
test('G-T05 missing required fields and concurrent profile writes cannot complete; concurrent completion retry is idempotent', async () => {
  const originals = [User.findById, User.findOneAndUpdate]; let record = base();
  try {
    User.findById = () => query(record); User.findOneAndUpdate = () => query(null);
    let res = response(); await controller.complete({ body: { revision: 3 }, user: { _id: owner } }, res); assert.equal(res.code, 409);
    record = { ...base(), profile: { ...base().profile, skills: [] } }; await assert.rejects(controller.complete({ body: { revision: 3 }, user: { _id: owner } }, response()), { status: 400 });
    record = base(); User.findOneAndUpdate = () => { record = { ...record, onboardingCompleted: true, profileRevision: 4 }; return query(null); };
    res = response(); await controller.complete({ body: { revision: 3 }, user: { _id: owner } }, res); assert.equal(res.value.data.onboardingCompleted, true);
  } finally { [User.findById, User.findOneAndUpdate] = originals; }
});
test('G-T04/G-T05 actual HTTP guards/allowlist for incomplete user, no unintended logout, public guest browsing preserved (mock storage)', async () => {
  const originals = [User.findById, Bucket.findOneAndUpdate, Hackathon.find, Hackathon.countDocuments, User.findOneAndUpdate]; const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomBytes(48).toString('hex'); let server;
  try {
    const record = base(); User.findById = () => query(record); Bucket.findOneAndUpdate = async () => ({ count: 1 });
    Hackathon.find = () => ({ sort() { return this; }, skip() { return this; }, limit() { return this; }, lean: async () => [] }); Hackathon.countDocuments = async () => 0;
    const app = require('../src/app')({ clientOrigin: 'http://localhost:5173', recoveryConfig: null, emailChangeConfig: null, authSecurityConfig: { keySecret: randomBytes(32).toString('hex'), trustProxy: false } });
    server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve)); const baseUrl = `http://127.0.0.1:${server.address().port}/api`; const token = tokenFor(record);
    async function request(path, method = 'GET', body, authenticated = true) {
      const res = await fetch(baseUrl + path, { method, headers: { ...(authenticated ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); return { status: res.status, value: await res.json() };
    }
    for (const path of ['/dashboard', '/teams', '/registrations', `/users/${target}/profile`, '/profile/me/activity', '/profile/me/preview', '/admin/statistics', '/admin/hackathons']) {
      const res = await request(path); assert.equal(res.status, 403, path); assert.equal(res.value.code, 'ONBOARDING_REQUIRED');
    }
    for (const path of ['/teams', '/registrations', '/hackathons', `/teams/${target}/tasks`, `/teams/${target}/join-requests`, '/teams/join']) {
      const res = await request(path, 'POST', {}); assert.equal(res.status, 403, path); assert.equal(res.value.code, 'ONBOARDING_REQUIRED');
    }
    assert.equal((await request('/auth/me')).value.data.onboardingCompleted, false); assert.equal((await request('/profile/me')).status, 200);
    User.findOneAndUpdate = filter => { assert.equal(String(filter._id), owner); return query({ ...record, profileRevision: 4 }); };
    assert.equal((await request('/profile/me', 'PATCH', { revision: 3, profile: { headline: 'H' } })).status, 200);
    assert.equal((await request('/profile/me/privacy', 'PATCH', { revision: 3, visibility: 'private' })).status, 200);
    assert.equal((await request('/auth/change-password', 'POST', {})).status, 400); assert.equal((await request('/auth/logout-all', 'POST', { extra: true })).status, 400);
    assert.equal((await request('/auth/verify-email-change', 'POST', { token: 'x' }, false)).status, 503);
    assert.equal((await request('/profile/me/complete-onboarding', 'POST', { revision: 3 }, false)).status, 401);
    assert.equal((await request('/hackathons', 'GET', undefined, false)).status, 200);
    record.onboardingCompleted = true; // current User state, no new JWT required
    assert.equal((await request('/profile/me')).value.data.onboardingCompleted, true);
  } finally { [User.findById, Bucket.findOneAndUpdate, Hackathon.find, Hackathon.countDocuments, User.findOneAndUpdate] = originals; if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous; if (server) await new Promise(resolve => server.close(resolve)); }
});
test('G-T04 incomplete profile unavailable; current invite/request endpoints block incomplete callers before writes (HTTP/model doubles)', async () => {
  const JoinRequest = require('../src/models/TeamJoinRequest');
  const originals = [User.findById, Team.findOne, JoinRequest.create];
  const previous = process.env.JWT_SECRET; process.env.JWT_SECRET = randomBytes(48).toString('hex');
  let server, writes = 0;
  try {
    User.findById = () => query({ ...base(), _id: target });
    const res = response(); await require('../src/controllers/publicProfile.controller').get({ user: { _id: owner }, params: { userId: target } }, res); assert.equal(res.code, 404); assert.deepEqual(Object.keys(res.value), ['message']);
    Team.findOne = () => { writes++; assert.fail('incomplete caller must not reach invite lookup'); };
    JoinRequest.create = () => { writes++; assert.fail('incomplete caller must not create requests'); };
    const caller = base(); User.findById = () => query(caller);
    const app = require('../src/app')({ clientOrigin: 'http://localhost:5173', recoveryConfig: null, emailChangeConfig: null,
      authSecurityConfig: { keySecret: randomBytes(32).toString('hex'), trustProxy: false } });
    server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
    for (const [path, body] of [['/teams/join', { inviteCode: 'ABC123' }], [`/teams/${target}/join-requests`, { message: 'Hello' }]]) {
      const result = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, { method: 'POST',
        headers: { Authorization: `Bearer ${tokenFor(caller)}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      assert.equal(result.status, 403); assert.equal((await result.json()).code, 'ONBOARDING_REQUIRED');
    }
    assert.equal(writes, 0);
  } finally {
    [User.findById, Team.findOne, JoinRequest.create] = originals;
    if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous;
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  }
});
