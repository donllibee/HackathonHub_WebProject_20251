const test = require('node:test');
const assert = require('node:assert/strict');
const { Types } = require('mongoose');
const { parseActivityQuery, pageResult, activityDto } = require('../src/utils/profileActivity');
const Team = require('../src/models/Team');
const Task = require('../src/models/Task');
const Registration = require('../src/models/Registration');
const activity = require('../src/controllers/profileActivity.controller');
const dashboard = require('../src/controllers/dashboard.controller');
const id = n => new Types.ObjectId(n.toString(16).padStart(24, '0'));
const owner = id(1); const teamId = id(2); const date = new Date('2026-12-17T00:00:00.000Z');
test('Profile route keeps no-store and rejects own-profile queries while allowing activity query validation', () => {
  const router = require('../src/routes/profile.routes');
  let cache; let passed = false; let status;
  const res = { set: (key, value) => { cache = [key, value]; }, status: code => { status = code; return res; }, json() {} };
  router.stack[0].handle({}, res, () => { passed = true; });
  assert.equal(passed, true); assert.deepEqual(cache, ['Cache-Control', 'no-store']);
  const guard = router.stack[2].handle;
  passed = false;
  guard({ method: 'GET', path: '/me', query: { kind: 'tasks' } }, res, () => { passed = true; });
  assert.equal(status, 400); assert.equal(passed, false);
  guard({ method: 'GET', path: '/me/activity', query: { kind: 'tasks' } }, res, () => { passed = true; });
  assert.equal(passed, true);
  passed = false;
  guard({ method: 'GET', path: '/me/activity', query: { kind: 'tasks' }, body: {} }, res, () => { passed = true; });
  assert.equal(passed, false);
});
function query(records, inspect = {}) {
  return { select(value) { inspect.select = value; return this; }, populate(...value) { inspect.populate = value; return this; }, sort(value) { inspect.sort = value; return this; }, limit(value) { inspect.limit = value; return this; }, async lean() { return records; } };
}
test('activity query contract rejects unknown/duplicate/invalid kind, limit and cursors', () => {
  assert.deepEqual(parseActivityQuery({ kind: 'tasks' }), { kind: 'tasks', limit: 10, after: {} });
  assert.equal(parseActivityQuery({ kind: 'teams', limit: '20' }).limit, 20);
  for (const input of [{}, { kind: 'all' }, { kind: ['tasks', 'teams'] }, { kind: 'tasks', userId: String(id(3)) },
    ...['0', '21', '-1', '1.5', '01', ' 1', '', ['1', '2']].map(limit => ({ kind: 'tasks', limit })),
    ...['', '%', 'a'.repeat(513), Buffer.from('{}').toString('base64url')].map(cursor => ({ kind: 'tasks', cursor }))]) assert.throws(() => parseActivityQuery(input), { status: 400 });
});
test('cursor validates kind/date/shape and tie-breaks updatedAt then ObjectId', () => {
  const rows = [3, 2, 1].map(n => ({ _id: id(n), updatedAt: date }));
  const page = pageResult(rows, 'tasks', 2, row => ({ _id: String(row._id) }));
  assert.equal(page.items.length, 2);
  const parsed = parseActivityQuery({ kind: 'tasks', cursor: page.nextCursor });
  assert.deepEqual(parsed.after, { $or: [{ updatedAt: { $lt: date } }, { updatedAt: date, _id: { $lt: id(2) } }] });
  assert.equal(pageResult(rows.slice(0, 2), 'tasks', 2, row => row).nextCursor, null);
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  for (const cursor of [encode({ kind: 'teams', updatedAt: date.toISOString(), _id: String(id(2)) }),
    encode({ kind: 'tasks', updatedAt: '2026-02-30T00:00:00.000Z', _id: String(id(2)) }),
    encode({ kind: 'tasks', updatedAt: date.toISOString(), _id: { $ne: null } }),
    encode({ kind: 'tasks', updatedAt: date.toISOString(), _id: String(id(2)), userId: 'other' }), page.nextCursor + '=']) assert.throws(() => parseActivityQuery({ kind: 'tasks', cursor }), { status: 400 });
});
test('activity DTO omits private/security fields and supports archived/dangling summaries', () => {
  const record = { _id: id(4), status: 'saved', title: 'Task', name: 'Team', leaderId: owner, createdAt: date, updatedAt: date, passwordHash: 'hidden', memberIds: [owner], description: 'private', email: 'private', hackathonId: { _id: id(5), title: 'Archived', archived: true, description: 'hidden' } };
  assert.deepEqual(activityDto(record, 'registrations', owner), { _id: String(id(4)), status: 'saved', createdAt: date, updatedAt: date, hackathon: { _id: String(id(5)), title: 'Archived', archived: true } });
  assert.equal(activityDto({ ...record, hackathonId: null }, 'teams', owner).hackathon, null);
  assert.equal(activityDto(record, 'teams', owner).relationship, 'leader');
  assert.equal(activityDto(record, 'teams', id(9)).relationship, 'member');
  assert.deepEqual(activityDto(record, 'tasks', owner), { _id: String(id(4)), title: 'Task', status: 'saved', updatedAt: date, team: null });
});
test('activity queries bind owner/membership at every category and page (mock contract only)', async () => {
  const originals = [Team.find, Task.find, Registration.find];
  try {
    for (const kind of ['registrations', 'teams', 'tasks']) {
      const inspect = {}; let base; let taskScope;
      Team.find = filter => { base = filter; return query(kind === 'tasks' ? [{ _id: teamId, name: 'Own team' }] : [], kind === 'teams' ? inspect : {}); };
      Registration.find = filter => { base = filter; return query([], inspect); };
      Task.find = filter => { taskScope = filter; return query([], inspect); };
      const cursor = pageResult([{ _id: id(4), updatedAt: date }, { _id: id(3), updatedAt: date }], kind, 1, row => row).nextCursor;
      let result;
      await activity.get({ user: { _id: owner, role: 'admin' }, query: { kind, limit: '1', cursor } }, { json: value => { result = value; } });
      assert.deepEqual(inspect.sort, { updatedAt: -1, _id: -1 }); assert.equal(inspect.limit, 2);
      if (kind === 'tasks') { assert.deepEqual(base, { memberIds: owner }); assert.deepEqual(taskScope.teamId, { $in: [teamId] }); assert.equal(taskScope.assigneeId, owner); assert.ok(taskScope.$or); }
      else { assert.equal(base[kind === 'teams' ? 'memberIds' : 'userId'], owner); assert.ok(base.$or); assert.deepEqual(inspect.populate, ['hackathonId', '_id title archived']); }
      assert.deepEqual(result, { data: { items: [], nextCursor: null } });
    }
  } finally { [Team.find, Task.find, Registration.find] = originals; }
});
test('Dashboard additive fields preserve counts, deadline ties/limit and recent shape (mock contract)', async () => {
  const originals = [Team.find, Team.countDocuments, Task.find, Task.countDocuments, Registration.countDocuments, Registration.aggregate];
  try {
    Team.find = filter => { assert.deepEqual(filter, { memberIds: owner }); return query([{ _id: teamId, name: 'Own team' }]); };
    Team.countDocuments = async filter => { assert.deepEqual(filter, { memberIds: owner, leaderId: owner }); return 1; };
    Registration.countDocuments = async filter => { assert.equal(filter.userId, owner); return filter.status ? 2 : 7; };
    Registration.aggregate = async pipeline => { assert.equal(pipeline[0].$match.userId, owner); assert.deepEqual(pipeline.at(-1), { $limit: 5 }); return [{ _id: id(9), title: 'Hackathon', type: 'hackathon', dueDate: date }]; };
    Task.countDocuments = async filter => { assert.equal(filter.assigneeId, owner); assert.deepEqual(filter.teamId, { $in: [teamId] }); return filter.status ? 1 : 3; };
    const recent = { _id: id(8), teamId, title: 'Task', status: 'done', dueDate: date, updatedAt: date };
    Task.find = filter => {
      assert.equal(filter.assigneeId, owner); assert.deepEqual(filter.teamId, { $in: [teamId] });
      const info = {}; const q = query(filter.status ? [1, 2, 3, 4, 5].map(n => ({ _id: id(n + 10), teamId, title: 'Pending', dueDate: date })) : [recent], info);
      const lean = q.lean; q.lean = async () => { assert.equal(info.limit, 5); assert.deepEqual(info.sort, filter.status ? { dueDate: 1, _id: 1 } : { updatedAt: -1, _id: 1 }); return lean(); }; return q;
    };
    let result; let cache;
    await dashboard.get({ user: { _id: owner } }, { set: (key, value) => { cache = [key, value]; }, json: value => { result = value.data; } });
    assert.deepEqual(cache, ['Cache-Control', 'no-store']);
    assert.deepEqual([result.savedCount, result.registeredCount, result.teamCount, result.ledTeamCount, result.assignedCount, result.doneCount, result.completionRate], [7, 2, 1, 1, 3, 1, 33]);
    assert.equal(result.upcomingDeadlines.length, 5); assert.equal(result.upcomingDeadlines[0].type, 'hackathon');
    assert.deepEqual(result.recentTasks, [{ ...recent, team: { _id: teamId, name: 'Own team' } }]);
    Team.find = () => query([]); Team.countDocuments = async () => 0; Registration.countDocuments = async () => 0; Registration.aggregate = async () => [];
    Task.countDocuments = async filter => { assert.deepEqual(filter.teamId, { $in: [] }); return 0; }; Task.find = () => query([]);
    await dashboard.get({ user: { _id: owner } }, { set() {}, json: value => { result = value.data; } });
    assert.equal(result.completionRate, 0); assert.equal(result.teamCount, 0); assert.deepEqual(result.recentTasks, []); assert.deepEqual(result.upcomingDeadlines, []);
  } finally { [Team.find, Team.countDocuments, Task.find, Task.countDocuments, Registration.countDocuments, Registration.aggregate] = originals; }
});
