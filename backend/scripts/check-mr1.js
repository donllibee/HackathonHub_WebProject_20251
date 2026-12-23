// MR1: real HTTP + transactions on a fresh, disposable loopback replica set.
// Never loads dotenv, starts the sync scheduler or contacts external providers.
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');

async function run() {
  const uri = process.env.MR1_TEST_URI;
  if (!/^mongodb:\/\/127\.0\.0\.1:\d+\/hackathonhub_mr1_test_[a-z0-9_]+\?replicaSet=mr1$/.test(uri || '')) {
    throw new Error('MR1_TEST_URI must use a dedicated loopback MR1 replica set and test database.');
  }
  const preflight = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  let ownsDatabase = false, server, checks = 0;
  const check = (actual, expected) => { assert.deepEqual(actual, expected); checks++; };
  try {
    await preflight.connect();
    assert.equal((await preflight.db().listCollections().toArray()).length, 0, 'Refusing a reused database');
    ownsDatabase = true;
    await preflight.close();
    process.env.JWT_SECRET = randomBytes(48).toString('hex');
    process.env.AUTH_RATE_KEY_SECRET = randomBytes(48).toString('hex');
    await mongoose.connect(uri);
    const User = require('../src/models/User'), Team = require('../src/models/Team');
    const Task = require('../src/models/Task'), Hackathon = require('../src/models/Hackathon');
    const JoinRequest = require('../src/models/TeamJoinRequest');
    const Registration = require('../src/models/Registration');
    await Promise.all([User, Team, Task, Hackathon, JoinRequest, Registration].map(model => model.init()));
    const app = require('../src/app')({ clientOrigin: 'http://127.0.0.1:5179' });
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
    const password = `Mr1!${randomBytes(18).toString('hex')}`;
    const passwordHash = await require('bcrypt').hash(password, 12);
    const users = await User.create(['Leader', 'Member', 'Receiver', 'Outsider'].map((name, index) => ({
      name: `MR1 ${name}`, email: `mr1-${randomBytes(8).toString('hex')}@example.invalid`, passwordHash,
      role: index === 3 ? 'admin' : 'user', onboardingCompleted: true,
      privacy: { visibility: 'members', showEmail: false, showActivity: false },
    })));
    const [leader, member, receiver] = users;
    const tokens = users.map(user => require('../src/utils/auth').tokenFor(user));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function request(path, { user = 0, method = 'GET', body } = {}) {
      const response = await fetch(base + path, { method, headers: {
        ...(user === null ? {} : { Authorization: `Bearer ${tokens[user]}` }),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      return { status: response.status, value: await response.json() };
    }
    let sequence = 0;
    async function fixture() {
      const hackathon = await Hackathon.create({ title: `MR1 Event ${++sequence}`, organizer: 'Fixture', topic: 'Web',
        description: 'Disposable merge verification', format: 'online', location: 'Online',
        registrationUrl: 'https://example.invalid/register', registrationDeadline: '2030-01-01', startDate: '2030-01-02' });
      const team = await Team.create({ name: `MR1 Team ${sequence}`, hackathonId: hackathon._id, leaderId: leader._id,
        memberIds: [leader._id, member._id, receiver._id], visibility: 'private' });
      const tasks = await Task.create(['todo', 'in_progress', 'in_review', 'done'].map((status, index) => ({
        teamId: team._id, title: `MR1 ${status}`, assigneeId: member._id, status, dueDate: '2030-01-01',
        submittedAt: new Date(), reviewedAt: new Date(), lastReviewDecision: index === 3 ? 'approved' : 'rejected', reviewComment: 'Previous feedback',
      })));
      return { team, tasks, path: `/teams/${team._id}` };
    }
    const first = await fixture();
    check((await request(`${first.path}/leave`, { user: null, method: 'POST', body: {} })).status, 401);
    for (const [path, method, body] of [['/leave', 'POST', {}], [`/members/${member._id}`, 'DELETE', {}], ['', 'DELETE', {}]]) {
      check((await request(first.path + path, { user: 3, method, body })).status, 404);
    }
    check((await request(first.path, { user: 1, method: 'DELETE' })).status, 403);
    check((await request(`${first.path}/members/${receiver._id}`, { user: 1, method: 'DELETE' })).status, 403);
    check((await request(`${first.path}/members/${leader._id}`, { method: 'DELETE' })).status, 409);
    check((await request(`${first.path}/leave`, { method: 'POST', body: {} })).status, 409);
    for (const reassignTo of [String(member._id), String(users[3]._id), 'invalid']) {
      check((await request(`${first.path}/members/${member._id}`, { method: 'DELETE', body: { reassignTo } })).status, 400);
    }
    check((await request(`${first.path}/leave`, { user: 1, method: 'POST', body: { userId: String(receiver._id) } })).status, 400);
    check((await Team.findById(first.team._id)).memberIds.length, 3);
    // A failure after the first update must roll back the task and membership writes.
    const originalUpdate = Task.updateMany; let updates = 0;
    Task.updateMany = function (...args) { if (++updates === 2) throw new Error('MR1 rollback probe'); return originalUpdate.apply(this, args); };
    try { check((await request(`${first.path}/members/${member._id}`, { method: 'DELETE' })).status, 500); }
    finally { Task.updateMany = originalUpdate; }
    check((await Task.findById(first.tasks[0]._id)).assigneeId.toString(), String(member._id));
    check((await Team.findById(first.team._id)).memberIds.length, 3);
    const removed = await request(`${first.path}/members/${member._id}`, { method: 'DELETE', body: { reassignTo: String(receiver._id) } });
    check(removed, { status: 200, value: { data: null } });
    for (const task of first.tasks.slice(0, 3)) {
      const current = await Task.findById(task._id);
      check([String(current.assigneeId), current.status, current.submittedAt, current.reviewedAt, current.lastReviewDecision, current.reviewComment, current.formerAssigneeLabel],
        [String(receiver._id), 'todo', null, null, null, '', null]);
    }
    const formerId = first.tasks[3]._id;
    let former = await Task.findById(formerId);
    check([former.assigneeId, former.formerAssigneeLabel, former.status, former.reviewComment], [null, 'someone we used to know', 'done', 'Previous feedback']);
    check((await request(first.path, { user: 1 })).status, 404);
    const personal = await request('/my-tasks', { user: 2 });
    check(personal.value.data.items.filter(task => task.teamId === String(first.team._id)).length, 3);
    check(personal.value.data.items.some(task => task._id === String(formerId)), false);
    check((await request('/my-tasks', { user: 1 })).value.data.items.length, 0);
    let profile = await request(`/users/${member._id}/profile`);
    check(profile.status, 200);
    check(profile.value.data.sharedStatistics, undefined); check(profile.value.data.email, undefined);
    check((await request(`${first.path}/tasks/${formerId}`, { method: 'PATCH', body: { title: 'Edited former task' } })).status, 200);
    check((await request(`${first.path}/tasks/${formerId}`, { method: 'PATCH', body: { assigneeId: String(leader._id) } })).status, 409);
    check((await request(`${first.path}/tasks/${formerId}/status`, { user: 2, method: 'PATCH', body: { status: 'in_progress' } })).status, 403);
    check((await request(`${first.path}/tasks/${formerId}/reopen`, { user: 2, method: 'POST', body: {} })).status, 403);
    const reopened = await request(`${first.path}/tasks/${formerId}/reopen`, { method: 'POST', body: {} });
    check(reopened.status, 200);
    check([reopened.value.data.assigneeId, reopened.value.data.formerAssigneeLabel, reopened.value.data.status, reopened.value.data.reviewComment], [String(leader._id), null, 'in_progress', '']);
    check((await request(`${first.path}/tasks/${formerId}/reopen`, { method: 'POST', body: {} })).status, 409);
    // Explicit reassignment clears former metadata and review state.
    await Task.updateOne({ _id: formerId }, { $set: { formerAssigneeLabel: 'stale label' } });
    check((await request(`${first.path}/tasks/${formerId}`, { method: 'PATCH', body: { assigneeId: String(receiver._id) } })).status, 200);
    former = await Task.findById(formerId); check([former.status, former.formerAssigneeLabel], ['todo', null]);
    check((await request(`${first.path}/tasks/${formerId}/status`, { method: 'PATCH', body: { status: 'in_progress' } })).status, 403);
    // Legacy missing dates remain blocked for update, status, review and reopen.
    await Task.collection.updateOne({ _id: formerId }, { $unset: { dueDate: '' }, $set: { status: 'done', assigneeId: null, formerAssigneeLabel: 'someone we used to know' } });
    check((await request(`${first.path}/tasks/${formerId}/reopen`, { method: 'POST', body: {} })).status, 400);
    check((await request(`${first.path}/tasks/${formerId}`, { method: 'PATCH', body: { title: 'No date' } })).status, 400);
    check((await request(`${first.path}/tasks/${formerId}`, { method: 'PATCH', body: { dueDate: '2030-01-01T00:00:00Z' } })).status, 200);
    check((await request(`${first.path}/tasks/${formerId}/reopen`, { method: 'POST', body: {} })).status, 200);
    await Task.collection.updateOne({ _id: formerId }, { $unset: { dueDate: '' }, $set: { status: 'in_review' } });
    check((await request(`${first.path}/tasks/${formerId}/review`, { method: 'POST', body: { decision: 'approve', comment: 'Review' } })).status, 400);
    check((await request(`${first.path}/tasks/${formerId}/status`, { method: 'PATCH', body: { status: 'in_review' } })).status, 400);
    check((await request(`${first.path}/tasks`, { method: 'POST', body: { title: 'Missing date', assigneeId: String(leader._id) } })).status, 400);
    const left = await fixture();
    check((await request(`${left.path}/leave`, { user: 1, method: 'POST', body: {} })), { status: 200, value: { data: null } });
    check(String((await Task.findById(left.tasks[0]._id)).assigneeId), String(leader._id));
    check((await request(`${left.path}/leave`, { user: 1, method: 'POST', body: {} })).status, 404);
    const race = await fixture();
    const raced = await Promise.all([
      request(`${race.path}/leave`, { user: 1, method: 'POST', body: { reassignTo: String(receiver._id) } }),
      request(`${race.path}/tasks/${race.tasks[0]._id}/status`, { user: 1, method: 'PATCH', body: { status: 'in_progress' } }),
    ]);
    check(raced[0].status, 200); check([200, 404].includes(raced[1].status), true);
    check([String((await Task.findById(race.tasks[0]._id)).assigneeId), (await Task.findById(race.tasks[0]._id)).status], [String(receiver._id), 'todo']);
    const deleted = await fixture();
    await JoinRequest.create({ teamId: deleted.team._id, userId: users[3]._id, status: 'pending' });
    check(await request(deleted.path, { method: 'DELETE', body: { leaderId: String(leader._id) } }).then(result => result.status), 400);
    check(await request(deleted.path, { method: 'DELETE' }), { status: 200, value: { data: null } });
    check(await Task.countDocuments({ teamId: deleted.team._id }), 0);
    check(await JoinRequest.countDocuments({ teamId: deleted.team._id }), 0);
    check(await Team.exists({ _id: deleted.team._id }), null);
    check(await Task.countDocuments({ teamId: first.team._id }), 4);
    check((await request(deleted.path)).status, 404);
    profile = await request(`/users/${receiver._id}/profile`);
    check(profile.status, 200);
    check(profile.value.data.sharedActivity.every(task => task.team._id !== String(deleted.team._id)), true);
    check(profile.value.data.email, undefined);
    check(Object.hasOwn(profile.value.data, 'passwordHash'), false);
    check(profile.value.data.sharedActivity.some(task => task.team._id === String(first.team._id)), true);
    console.log(`MR1 real MongoDB/HTTP: ${checks} assertions PASS (rollback/race/permissions/deadlines/privacy).`);
    if (process.env.MR1_BROWSER_STATE) {
      const browser = await fixture();
      await Registration.create({ userId: leader._id, hackathonId: browser.team.hackathonId });
      require('node:fs').writeFileSync(process.env.MR1_BROWSER_STATE, JSON.stringify({ base, teamId: String(browser.team._id), memberId: String(member._id),
        email: leader.email, memberEmail: member.email, password }));
      console.log('Disposable browser fixture ready; send a newline to finish and drop the test database.');
      await new Promise(resolve => { process.stdin.once('data', resolve); process.stdin.resume(); });
      process.stdin.pause();
    }
  } finally {
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    await preflight.close();
    if (ownsDatabase && mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    if (process.env.MR1_BROWSER_STATE) require('node:fs').rmSync(process.env.MR1_BROWSER_STATE, { force: true });
  }
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
