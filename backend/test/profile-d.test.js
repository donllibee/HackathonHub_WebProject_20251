const test = require('node:test');
const assert = require('node:assert/strict');
const { Types } = require('mongoose');
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Task = require('../src/models/Task');
const Hackathon = require('../src/models/Hackathon');
const Registration = require('../src/models/Registration');
const policy = require('../src/utils/profilePrivacy');
const rules = require('../src/utils/profile');
const controller = require('../src/controllers/publicProfile.controller');
const own = require('../src/controllers/profile.controller');
const teamsController = require('../src/controllers/team.controller');
const id = n => new Types.ObjectId(n.toString(16).padStart(24, '0'));
const viewer = id(1), targetId = id(2), shared = id(3);
const target = { _id: targetId, name: 'Target', email: 'hidden@example.test', role: 'admin', passwordHash: 'secret', authVersion: 5, profileRevision: 9, profile: { avatarColor: 'rose', availability: 'available', socialLinks: { github: 'https://github.com/example' } } };
function query(value) { return { select() { return this; }, sort() { return this; }, limit() { return this; }, async lean() { return value; } }; }
function response() { return { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(value) { this.value = value; return this; } }; }
test('D01 auth guards and no-store precede profile handlers; no preview injection', async () => {
  const { authenticate } = require('../src/middleware/auth');
  for (const router of [require('../src/routes/profile.routes'), require('../src/routes/userProfile.routes')]) {
    let cache; router.stack[0].handle({}, { set: (key, value) => { cache = [key, value]; } }, () => {});
    assert.deepEqual(cache, ['Cache-Control', 'no-store']); assert.equal(router.stack[1].handle, authenticate);
  }
  const res = response(); await authenticate({ get: () => '' }, res, () => assert.fail('guest accepted'));
  assert.equal(res.statusCode, 401);
  const router = require('../src/routes/userProfile.routes');
  const guard = router.stack.find(layer => layer.route).route.stack[0].handle;
  guard({ query: { preview: 'owner', viewerId: String(targetId) } }, res, () => assert.fail('query accepted'));
  assert.equal(res.statusCode, 400);
  await assert.rejects(controller.get({ params: { userId: 'invalid' }, user: { _id: viewer } }, response()), { status: 400 });
});
test('D02 complete visibility matrix including owner/admin/legacy', () => {
  for (const visibility of ['members', 'team_members', 'private']) {
    const user = { ...target, privacy: { visibility } };
    assert.equal(policy.canView(user, null, true), false);
    assert.equal(policy.canView(user, targetId, false), true);
    assert.equal(policy.canView(user, viewer, false), visibility === 'members');
    assert.equal(policy.canView(user, viewer, true), visibility !== 'private');
    // No RBAC input exists: admin follows precisely the same policy.
    assert.equal(policy.canView({ ...user, role: 'admin' }, viewer, false), visibility === 'members');
  }
  assert.equal(policy.canView(target, viewer, false), false); assert.equal(policy.canView(target, viewer, true), true);
  assert.deepEqual(policy.privacyOf(target), { visibility: 'team_members' });
});
test('D03 public DTO explicit allowlist, unified links and private email', () => {
  const dto = policy.publicDto(target, []);
  assert.deepEqual(Object.keys(dto), ['_id', 'name', 'profile', 'mutualTeams', 'hasMoreMutualTeams']);
  assert.deepEqual(Object.keys(dto.profile).sort(), [...Object.keys(rules.limits), 'avatarColor', 'preferredRole', 'experienceLevel', 'skills', 'availability', 'socialLinks'].sort());
  for (const flag of ['showEmail', 'showSocialLinks', 'showActivity']) {
    const result = policy.publicDto({ ...target, privacy: { [flag]: true } }, []);
    assert.equal('email' in result, false); assert.equal('socialLinks' in result.profile, true);
    assert.equal('sharedStatistics' in result, false);
  }
  const many = policy.publicDto(target, Array.from({ length: 11 }, (_, index) => ({ _id: id(index + 10), name: 'Team', memberIds: [viewer], secret: true })));
  assert.equal(many.mutualTeams.length, 10); assert.equal(many.hasMoreMutualTeams, true);
  assert.deepEqual(Object.keys(many.mutualTeams[0]), ['_id', 'name']);
});
test('D04 request-time membership, uniform404, limited activity scope and owner-only preview (mock DB)', async () => {
  const originals = [User.findById, Team.find, Task.find, Task.countDocuments];
  let current = { ...target, privacy: { visibility: 'team_members', showActivity: true } }; let common = [{ _id: shared, name: 'Shared' }]; let taskReads = 0;
  try {
    User.findById = value => { assert.ok([String(targetId), String(viewer)].includes(String(value))); return query(current); };
    Team.find = filter => { assert.deepEqual(filter, { memberIds: { $all: [viewer, targetId] } }); return query(common); };
    Task.countDocuments = async filter => { taskReads++; assert.deepEqual(filter.teamId, { $in: [shared] }); assert.equal(filter.assigneeId, targetId); return 1; };
    Task.find = filter => { assert.deepEqual(filter.teamId, { $in: [shared] }); return query([{ _id: id(8), teamId: shared, title: 'Shared Task', status: 'done', description: 'excluded', updatedAt: new Date() }]); };
    const req = { user: { _id: viewer, role: 'admin' }, params: { userId: String(targetId) } };
    let res = response(); await controller.get(req, res); assert.equal(res.statusCode, 200);
    assert.deepEqual(res.value.data.mutualTeams, [{ _id: String(shared), name: 'Shared' }]);
    assert.equal(res.value.data.sharedStatistics.assignedCount, 1); assert.equal(res.value.data.sharedActivity[0].description, undefined);
    common = []; res = response(); await controller.get(req, res); assert.equal(res.statusCode, 404);
    const denied = res.value;
    current = null; res = response(); await controller.get(req, res); assert.deepEqual(res.value, denied);
    current = { ...target, privacy: { visibility: 'members', showActivity: true } }; const before = taskReads;
    res = response(); await controller.get(req, res); assert.equal(res.value.data.sharedActivity, undefined); assert.equal(taskReads, before);
    // Preview only uses authenticated owner ID, and ignores unrelated target params.
    current = { ...target, _id: viewer, privacy: { visibility: 'private', showEmail: true } };
    for (const visibility of ['private', 'team_members', 'members']) {
      current.privacy = { visibility, showEmail: false, showSocialLinks: false, showActivity: false };
      res = response(); await controller.preview(req, res); assert.equal(res.statusCode, 200);
      assert.equal(res.value.data.email, current.email);
      assert.ok(res.value.data.profile.socialLinks);
      assert.equal(res.value.data.sharedActivity, undefined);
      assert.equal(taskReads, before);
    }
    current.privacy.visibility = 'members'; res = response(); await controller.preview(req, res);
    assert.equal(res.value.data._id, String(viewer)); assert.deepEqual(res.value.data.mutualTeams, []);
    current.privacy.visibility = 'private'; res = response(); await controller.get({ ...req, params: { userId: String(viewer) } }, res); assert.equal(res.statusCode, 200);
  } finally { [User.findById, Team.find, Task.find, Task.countDocuments] = originals; }
});
test('D05 Team summary email/avatars obey privacy and owner exception', () => {
  for (const visibility of ['members', 'team_members', 'private']) for (const showEmail of [false, true]) {
    const user = { ...target, privacy: { visibility, showEmail } };
    const summary = policy.teamUserSummary(user, viewer, true);
    assert.equal('email' in summary, false);
    assert.equal('avatarColor' in summary, visibility !== 'private');
    assert.equal(summary._id, String(targetId)); assert.equal(summary.privacy, undefined);
    assert.equal(policy.teamUserSummary(user, targetId, true).email, user.email);
  }
});
test('D05 Team list/detail/create share batch privacy filtering and saved prerequisite (model doubles)', async () => {
  const originals = [Team.find, Team.create, User.find, Hackathon.find, Hackathon.exists, Registration.exists]; let reads = 0, saved = true, creates = 0;
  const team = { _id: shared, name: 'Team', leaderId: viewer, memberIds: [viewer, targetId], hackathonId: id(4), toJSON() { return { _id: this._id, leaderId: this.leaderId, memberIds: this.memberIds }; } };
  try {
    Team.find = () => ({ sort: async () => [team, team] }); Team.create = async input => {
      creates++; assert.equal(input.leaderId, viewer); assert.deepEqual(input.memberIds, [viewer]); return team;
    };
    Registration.exists = async filter => {
      assert.deepEqual(filter, { userId: viewer, hackathonId: String(id(4)), status: { $in: ['saved', 'registered', 'preparing'] } }); return saved;
    };
    User.find = () => { reads++; return query([{ ...target, privacy: { visibility: 'private', showEmail: true } }, { ...target, _id: viewer }]); };
    Hackathon.find = () => query([]); Hackathon.exists = async () => true;
    let res = response(); await teamsController.list({ user: { _id: viewer } }, res); assert.equal(reads, 1);
    assert.equal(res.value.data[0].members[1].email, undefined);
    res = response(); await teamsController.detail({ user: { _id: viewer }, team }, res); assert.equal(res.value.data.members[1].avatarColor, undefined);
    res = response(); await teamsController.create({ user: { _id: viewer }, body: { name: 'Team', hackathonId: String(id(4)) } }, res); assert.equal(res.statusCode, 201); assert.equal(res.value.data.members[1].email, undefined);
    assert.equal(reads, 3); // One User batch for each list/detail/create, including two list rows.
    saved = false;
    await assert.rejects(teamsController.create({ user: { _id: viewer }, body: { name: 'Team', hackathonId: String(id(4)) } }, response()), { status: 403 });
    assert.equal(creates, 1); assert.equal(reads, 3);
  } finally { [Team.find, Team.create, User.find, Hackathon.find, Hackathon.exists, Registration.exists] = originals; }
});
test('D06 privacy strict visibility/shape/owner-only allowlist', () => {
  for (const value of [null, [], {}, { revision: 0 }, { revision: '0', showEmail: true }, { revision: -1, showEmail: true },
    ...['userId', 'profile', 'role', 'passwordHash', 'authVersion', 'privacy', 'teamId'].map(key => ({ revision: 0, showEmail: true, [key]: {} })),
    ...['true', 1, null, [], {}].map(showEmail => ({ revision: 0, showEmail })), { revision: 0, visibility: 'public' }, { revision: 0, visibility: ['members'] }]) assert.throws(() => policy.validatePrivacy(value), { status: 400 });
  assert.deepEqual(policy.validatePrivacy({ revision: 3, visibility: 'private' }), { revision: 3, set: { 'privacy.visibility': 'private' } });
});
test('D06 privacy atomic dotted CAS increments shared revision and preserves unrelated state (mock)', async () => {
  const original = User.findOneAndUpdate;
  try {
    User.findOneAndUpdate = (filter, update, options) => {
      assert.deepEqual(filter, { _id: viewer, ...rules.revisionFilter(0) });
      assert.deepEqual(update, { $set: { 'privacy.visibility': 'members' }, $inc: { profileRevision: 1 } }); assert.equal(options.runValidators, true);
      return query({ ...target, _id: viewer, profileRevision: 1 });
    };
    let res = response(); await own.updatePrivacy({ user: { _id: viewer }, query: {}, body: { revision: 0, visibility: 'members' } }, res); assert.equal(res.value.data.revision, 1);
    User.findOneAndUpdate = () => query(null); res = response(); await own.updatePrivacy({ user: { _id: viewer }, query: {}, body: { revision: 0, visibility: 'members' } }, res); assert.equal(res.statusCode, 409);
  } finally { User.findOneAndUpdate = original; }
});
test('D07 availability enum/schema validation, legacy fallback, own/public parity', async () => {
  assert.equal(rules.ownerDto(target).profile.availability, 'available'); assert.equal(rules.ownerDto({ ...target, profile: {} }).profile.availability, '');
  for (const availability of rules.availabilities) {
    assert.deepEqual(rules.validatePatch({ revision: 0, profile: { availability } }).set, { 'profile.availability': availability });
    const user = new User({ ...target, passwordHash: 'hash', profile: { availability } }); await user.validate();
    assert.equal(policy.publicDto(user, []).profile.availability, availability);
  }
  for (const availability of ['online', true, {}, null]) assert.throws(() => rules.validatePatch({ revision: 0, profile: { availability } }), { status: 400 });
});
test('D01/D03/D06 real HTTP routing/authentication/response contract with mocked User storage', async () => {
  const express = require('express'); const { randomBytes } = require('node:crypto');
  const original = [User.findById, User.findOneAndUpdate]; const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  const app = express(); app.use(express.json());
  app.use('/api/users', require('../src/routes/userProfile.routes')); app.use('/api/profile', require('../src/routes/profile.routes'));
  app.use(require('../src/middleware/error'));
  let server;
  try {
    const authUser = { _id: viewer, name: 'Viewer', authVersion: 0 };
    let current = { ...target, privacy: { visibility: 'members' } };
    User.findById = key => {
      const value = String(key) === String(viewer) ? authUser : current;
      return { ...query(value), then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); } };
    };
    const originalTeams = Team.find; Team.find = () => query([]);
    try {
      server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
      const base = `http://127.0.0.1:${server.address().port}`;
      const token = require('../src/utils/auth').tokenFor(authUser);
      async function request(path, method = 'GET', body, authenticated = true) {
        const response = await fetch(base + path, { method, headers: { ...(authenticated ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
        return { status: response.status, cache: response.headers.get('cache-control'), value: await response.json() };
      }
      const path = `/api/users/${targetId}/profile`;
      for (const [url, method, body] of [[path, 'GET'], ['/api/profile/me/privacy', 'PATCH', { revision: 0, showEmail: true }]]) {
        const result = await request(url, method, body, false); assert.equal(result.status, 401); assert.equal(result.cache, 'no-store');
      }
      let result = await request(path); assert.equal(result.status, 200); assert.equal(result.cache, 'no-store'); assert.equal(result.value.data.email, undefined); assert.equal(result.value.data.role, undefined);
      assert.equal((await request(path + '?viewerId=' + targetId)).status, 400);
      assert.equal((await request('/api/users/invalid/profile')).status, 400);
      current = { ...target, privacy: { visibility: 'private', showEmail: true } }; const denied = await request(path); assert.equal(denied.status, 404);
      current = null; assert.deepEqual((await request(path)).value, denied.value);
      for (const body of [{ revision: 0, showEmail: 'true' }, { revision: 0, showEmail: true, userId: String(targetId) }]) assert.equal((await request('/api/profile/me/privacy', 'PATCH', body)).status, 400);
      User.findOneAndUpdate = (filter, update) => { assert.equal(String(filter._id), String(viewer)); assert.deepEqual(update.$set, { 'privacy.visibility': 'members' }); return query(null); };
      assert.equal((await request('/api/profile/me/privacy', 'PATCH', { revision: 0, visibility: 'members' })).status, 409);
    } finally { Team.find = originalTeams; }
  } finally {
    [User.findById, User.findOneAndUpdate] = original;
    if (previousSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previousSecret;
    if (server) await new Promise(resolve => server.close(resolve));
  }
});
