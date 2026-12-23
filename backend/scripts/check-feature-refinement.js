// Runs only against a dedicated loopback database. Never loads backend/.env.
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const mongoose = require('mongoose');
mongoose.set('autoCreate', false);
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Task = require('../src/models/Task');
const Hackathon = require('../src/models/Hackathon');
const Registration = require('../src/models/Registration');
const JoinRequest = require('../src/models/TeamJoinRequest');

async function run() {
  const uri = process.env.REFINEMENT_TEST_URI;
  if (!uri || !/^mongodb:\/\/127\.0\.0\.1:\d+\/hackathonhub_refinement_test_[a-z0-9_]+\?replicaSet=refinement$/.test(uri)) throw new Error('REFINEMENT_TEST_URI must identify a dedicated loopback refinement test replica set/database.');
  let server; let checks = 0; let ownsDatabase = false;
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  process.env.AUTH_RATE_KEY_SECRET = randomBytes(48).toString('hex');
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    // Refuse a reused database; cleanup below only drops this newly created test DB.
    assert.equal((await mongoose.connection.db.listCollections().toArray()).length, 0, 'Test database must be empty');
    ownsDatabase = true;
    await Promise.all([User, Team, Task, Hackathon, Registration, JoinRequest].map(model => model.init()));
    const users = await User.create(['Owner', 'Teammate', 'Unrelated', 'Invited'].map((name, index) => ({
      name, email: `refinement-${index}@example.invalid`, passwordHash: 'test-fixture-no-login', onboardingCompleted: true,
      privacy: { visibility: 'members', showEmail: true, showSocialLinks: false, showActivity: false },
      profile: { bio: 'Community biography', socialLinks: { github: 'https://github.com/example' } },
    })));
    const hackathon = await Hackathon.create({ title: 'Refinement DB fixture', organizer: 'Test', description: 'Isolated test only', topic: 'Web', format: 'online', location: 'Online', registrationUrl: 'https://example.invalid/register', registrationDeadline: '2027-01-01T00:00:00Z', startDate: '2027-01-02T00:00:00Z', endDate: '2027-01-03T00:00:00Z' });
    const team = await Team.create({ name: 'Shared', hackathonId: hackathon._id, leaderId: users[0]._id, memberIds: [users[0]._id, users[1]._id], visibility: 'public' });
    await Registration.create({ userId: users[2]._id, hackathonId: hackathon._id });
    await JoinRequest.create({ userId: users[3]._id, teamId: team._id, status: 'pending' });
    const tokens = users.map(user => require('../src/utils/auth').tokenFor(user));
    server = require('../src/app')({ clientOrigin: 'http://localhost:5173' }).listen(0, '127.0.0.1'); await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function request(method, route, body, who, status) {
      const res = await fetch(base + route, { method, headers: { ...(who !== null ? { Authorization: `Bearer ${tokens[who]}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      const value = await res.json();
      assert.equal(res.status, status, `${method} ${route}: ${JSON.stringify(value)}`);
      assert.equal(JSON.stringify(value).includes('passwordHash'), false); checks++;
      return value.data;
    }
    const tasks = `/teams/${team._id}/tasks`;
    const input = { title: 'Task with deadline', assigneeId: String(users[0]._id), dueDate: '2026-01-01T00:00:00Z' };
    await request('POST', tasks, { title: 'Missing', assigneeId: input.assigneeId }, 0, 400);
    for (const dueDate of [null, '', '2026-02-30T00:00:00Z']) await request('POST', tasks, { ...input, dueDate }, 0, 400);
    const created = await request('POST', tasks, input, 0, 201);
    await request('PATCH', `${tasks}/${created._id}`, { dueDate: null }, 0, 400);
    await request('POST', tasks, input, 1, 403);
    await request('GET', tasks, undefined, 2, 404);
    await request('POST', tasks, input, null, 401);
    // Insert a legacy raw document, without weakening the production schema.
    const legacy = { _id: new mongoose.Types.ObjectId(), teamId: team._id, assigneeId: users[0]._id, title: 'Legacy deadline', description: '', status: 'todo', dueDate: null, createdAt: new Date(), updatedAt: new Date() };
    await Task.collection.insertOne(legacy);
    assert.equal((await request('GET', tasks, undefined, 0, 200)).find(task => task._id === String(legacy._id)).dueDate, null);
    await request('PATCH', `${tasks}/${legacy._id}`, { title: 'Edit without repair' }, 0, 400);
    await request('PATCH', `${tasks}/${legacy._id}/status`, { status: 'in_progress' }, 0, 400);
    await request('POST', `${tasks}/${legacy._id}/review`, { decision: 'approve', comment: 'Legacy' }, 0, 400);
    await request('POST', `${tasks}/${legacy._id}/reopen`, {}, 0, 400);
    await request('PATCH', `${tasks}/${legacy._id}`, { dueDate: '2027-01-01T00:00:00Z' }, 0, 200);
    assert.equal((await Task.findById(legacy._id)).dueDate.toISOString(), '2027-01-01T00:00:00.000Z'); checks++;
    await request('PATCH', `${tasks}/${created._id}/status`, { status: 'in_progress' }, 0, 200);
    await request('PATCH', `${tasks}/${created._id}/status`, { status: 'in_review' }, 0, 200);
    await request('POST', `${tasks}/${created._id}/review`, { decision: 'approve', comment: 'Reviewed' }, 0, 200);
    assert.equal((await Task.findById(created._id)).status, 'done'); checks++;
    await request('GET', '/my-tasks?deadline=none', undefined, 0, 400);
    const profile = `/users/${users[0]._id}/profile`;
    await request('GET', profile, undefined, null, 401);
    for (const who of [1, 2, 3]) {
      const dto = await request('GET', profile, undefined, who, 200);
      assert.equal(dto.email, undefined); assert.equal(dto.profile.socialLinks.github, 'https://github.com/example'); checks += 2;
      if (who === 1) { assert.equal(dto.sharedStatistics.teamCount, 1); assert.equal(dto.sharedStatistics.assignedCount, 2); checks += 2; }
      else { assert.equal(dto.sharedStatistics, undefined); assert.equal(dto.sharedActivity, undefined); checks += 2; }
    }
    assert.equal((await request('GET', '/profile/me', undefined, 0, 200)).email, users[0].email); checks++;
    await request('GET', '/profile/me/activity?userId=' + users[0]._id, undefined, 2, 400);
    await request('GET', profile + '?teamId=' + team._id, undefined, 2, 400);
    await request('PATCH', '/profile/me/privacy', { revision: 0, showEmail: true }, 0, 400);
    await request('PATCH', '/profile/me/privacy', { revision: 0, visibility: 'private', userId: String(users[1]._id) }, 0, 400);
    const saved = await request('PATCH', '/profile/me/privacy', { revision: 0, visibility: 'private' }, 0, 200);
    assert.deepEqual(saved.privacy, { visibility: 'private' }); checks++;
    await request('PATCH', '/profile/me/privacy', { revision: 0, visibility: 'members' }, 0, 409);
    for (const who of [1, 2, 3]) await request('GET', profile, undefined, who, 404);
    await request('GET', '/profile/me/preview', undefined, 0, 200);
    // Membership is re-evaluated from committed DB state, not cached flags/invitations.
    await request('PATCH', '/profile/me/privacy', { revision: saved.revision, visibility: 'team_members' }, 0, 200);
    await request('GET', profile, undefined, 1, 200);
    await Team.updateOne({ _id: team._id }, { $pull: { memberIds: users[1]._id } });
    await request('GET', profile, undefined, 1, 404);
    assert.equal(await Task.countDocuments({ teamId: team._id }), 2); checks++;
    console.log(`Feature refinement DB/API: ${checks} checks PASS (real isolated MongoDB replica set).`);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (ownsDatabase && mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
