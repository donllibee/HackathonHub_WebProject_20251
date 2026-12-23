const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Task = require('../src/models/Task');
const { taskInput } = require('../src/utils/teamInput');
const parseQuery = require('../src/utils/personalTaskQuery');
const privacy = require('../src/utils/profilePrivacy');
const publicProfile = require('../src/controllers/publicProfile.controller');
const taskController = require('../src/controllers/task.controller');
const id = n => new mongoose.Types.ObjectId(n.toString(16).padStart(24, '0'));
const owner = id(1), viewer = id(2), teamId = id(3), taskId = id(4);
const query = value => ({ select() { return this; }, sort() { return this; }, limit() { return this; }, session() { return this; }, lean: async () => value, then: (ok, bad) => Promise.resolve(value).then(ok, bad) });
const response = () => ({ statusCode: 200, status(code) { this.statusCode = code; return this; }, json(value) { this.value = value; return this; } });

test('FR02 deadline create/update validation and schema reject null, blank, missing and impossible dates', async () => {
  const base = { title: 'Task', assigneeId: String(owner), dueDate: '2026-12-24T10:00:00Z' };
  assert.equal(taskInput(base).dueDate, base.dueDate);
  for (const value of [undefined, null, '', '2026-02-30T10:00:00Z', 'invalid', 0]) {
    const input = { ...base, dueDate: value };
    if (value === undefined) delete input.dueDate;
    assert.throws(() => taskInput(input), { status: 400 });
    if (value !== undefined) assert.throws(() => taskInput({ dueDate: value }, true), { status: 400 });
    if ([undefined, null, '', 'invalid'].includes(value)) await assert.rejects(new Task({ ...input, teamId }).validate());
  }
  assert.throws(() => parseQuery({ deadline: 'none' }), { status: 400 });
  assert.equal(parseQuery({ deadline: 'due_soon' }).deadline, 'due_soon');
});

test('FR02 actual local HTTP task API rejects missing deadline and repairs legacy task (model doubles, no DB)', async () => {
  const original = [mongoose.startSession, Team.findOneAndUpdate, Task.create, Task.findOne];
  const express = require('express');
  let server; let writes = 0;
  const legacy = { _id: taskId, assigneeId: owner, status: 'todo', dueDate: null, async save() { writes++; } };
  try {
    mongoose.startSession = async () => ({ withTransaction: fn => fn(), async endSession() {} });
    Team.findOneAndUpdate = () => query({ _id: teamId, leaderId: owner, memberIds: [owner] });
    Task.create = async ([value]) => { writes++; return [value]; };
    Task.findOne = () => query(legacy);
    const app = express(); app.use(express.json());
    // Authentication/membership are covered separately; this fixture supplies a verified leader.
    app.use('/tasks', (req, res, next) => { req.user = { _id: owner }; next(); }, require('../src/routes/task.routes'));
    app.use((error, req, res, next) => res.status(error.status || 500).json({ message: error.message }));
    server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
    const url = `http://127.0.0.1:${server.address().port}/tasks`;
    const request = (path, method, body) => fetch(url + path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal((await request('', 'POST', { title: 'Task', assigneeId: String(owner) })).status, 400);
    assert.equal(writes, 0);
    assert.equal((await request('', 'POST', { title: 'Task', assigneeId: String(owner), dueDate: '2026-12-24T10:00:00Z' })).status, 201);
    assert.equal((await request(`/${taskId}`, 'PATCH', { title: 'Legacy edit' })).status, 400);
    assert.equal((await request(`/${taskId}`, 'PATCH', { dueDate: null })).status, 400);
    assert.equal((await request(`/${taskId}`, 'PATCH', { title: 'Repaired', dueDate: '2026-12-25T10:00:00Z' })).status, 200);
    assert.equal(writes, 2); assert.equal(legacy.title, 'Repaired');
  } finally {
    [mongoose.startSession, Team.findOneAndUpdate, Task.create, Task.findOne] = original;
    if (server) await new Promise(resolve => server.close(resolve));
  }
});

test('FR04 legacy sharing flags cannot disclose login email or hide community links', () => {
  for (const flag of [false, true]) {
    const user = { _id: owner, name: 'Owner', email: 'private@example.test', passwordHash: 'hidden', authVersion: 99,
      privacy: { visibility: 'members', showEmail: flag, showSocialLinks: flag, showActivity: flag },
      profile: { socialLinks: { github: 'https://github.com/example' } } };
    const dto = privacy.publicDto(user, []);
    assert.equal(dto.profile.socialLinks.github, user.profile.socialLinks.github);
    for (const key of ['email', 'passwordHash', 'authVersion', 'privacy', 'role']) assert.equal(dto[key], undefined);
    assert.equal(privacy.teamUserSummary(user, viewer, true).email, undefined);
    assert.equal(privacy.publicDto(user, [], true).email, user.email);
  }
  for (const key of ['showEmail', 'showSocialLinks', 'showActivity', 'userId']) assert.throws(() => privacy.validatePrivacy({ revision: 0, visibility: 'members', [key]: true }), { status: 400 });
});

test('FR04 activity is membership-scoped with flags disabled; invites/unrelated users cannot read it (model doubles)', async () => {
  const originals = [User.findById, Team.find, Task.find, Task.countDocuments];
  let teams = []; let reads = 0; let visibility = 'members';
  try {
    User.findById = () => query({ _id: owner, name: 'Owner', privacy: { visibility, showActivity: false } });
    Team.find = filter => { assert.deepEqual(filter, { memberIds: { $all: [viewer, owner] } }); return query(teams); };
    Task.countDocuments = async filter => { reads++; assert.deepEqual(filter.teamId, { $in: [teamId] }); assert.equal(filter.assigneeId, owner); return 0; };
    Task.find = () => query([]);
    const req = { user: { _id: viewer }, params: { userId: String(owner) } };
    for (const relation of ['unrelated', 'pending-invitation', 'same-hackathon']) {
      const res = response(); await publicProfile.get(req, res);
      assert.equal(res.statusCode, 200, relation); assert.equal(res.value.data.sharedStatistics, undefined); assert.equal(reads, 0);
    }
    teams = [{ _id: teamId, name: 'Shared team' }];
    let res = response(); await publicProfile.get(req, res);
    assert.deepEqual(res.value.data.sharedStatistics, { teamCount: 1, assignedCount: 0, doneCount: 0 }); assert.equal(reads, 2);
    visibility = 'private'; res = response(); await publicProfile.get(req, res); assert.equal(res.statusCode, 404); assert.equal(reads, 2);
  } finally { [User.findById, Team.find, Task.find, Task.countDocuments] = originals; }
});
