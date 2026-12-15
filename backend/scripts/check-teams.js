const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const path = require('node:path');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const User = require('../src/models/User'), Team = require('../src/models/Team'), Task = require('../src/models/Task'), Hackathon = require('../src/models/Hackathon');
async function run() {
  const users = [], hacks = [], teams = []; let server, passed = 0;
  const tag = randomBytes(8).toString('hex'); process.env.JWT_SECRET = randomBytes(48).toString('hex');
  try {
    console.log('Connecting isolated Atlas test database…');
    await mongoose.connect(require('../src/config/env')().mongodbUri, { dbName: 'hackathonhub_auth_test', serverSelectionTimeoutMS: 5000 });
    console.log('Connected; initializing Team/Task indexes…');
    await Promise.all([Team.init(), Task.init()]);
    console.log('Indexes ready; preparing owned fixtures…');
    for (let i = 0; i < 5; i++) { const _id = new mongoose.Types.ObjectId(); users.push(_id); await User.create({ _id, name: `Team test ${i}`, email: `${tag}-${i}@example.invalid`, passwordHash: 'fixture-no-login', role: i === 4 ? 'admin' : 'user' }); }
    for (let i = 0; i < 2; i++) { const _id = new mongoose.Types.ObjectId(); hacks.push(_id); await Hackathon.create({ ...require('./seed-hackathons').demoRecords()[0], _id }); }
    const tokens = users.map(userId => jwt.sign({ userId: String(userId) }, process.env.JWT_SECRET, { expiresIn: '1h' }));
    server = require('../src/app')({ clientOrigin: 'http://localhost:5173' }).listen(0, '127.0.0.1'); await once(server, 'listening');
    const root = `http://127.0.0.1:${server.address().port}/api`;
    async function request(method, route, body, who, expected) {
      const response = await fetch(root + route, { method, headers: { 'Content-Type': 'application/json', ...(who !== null ? { Authorization: `Bearer ${tokens[who]}` } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      assert.equal(response.status, expected, `${method} ${route}`); const result = await response.json();
      assert.deepEqual(Object.keys(result), [expected >= 400 ? 'message' : 'data']); assert.ok(!JSON.stringify(result).includes('passwordHash')); passed++; return result.data;
    }
    await request('GET', '/teams', undefined, null, 401);
    await request('POST', '/teams', { name: ' ', hackathonId: String(hacks[0]) }, 0, 400);
    await request('POST', '/teams', { name: 'A', hackathonId: String(hacks[0]), leaderId: String(users[1]) }, 0, 400);
    const a = await request('POST', '/teams', { name: 'A', hackathonId: String(hacks[0]) }, 0, 201); teams.push(a._id);
    const b = await request('POST', '/teams', { name: 'B', hackathonId: String(hacks[0]) }, 2, 201); teams.push(b._id);
    const route = `/teams/${a._id}`, tasks = route + '/tasks';
    await request('POST', '/teams', { name: 'Duplicate', hackathonId: String(hacks[0]) }, 0, 409);
    for (const who of [1, 2, 4]) { await request('GET', route, undefined, who, 404); await request('GET', tasks, undefined, who, 404); }
    await request('GET', '/teams/bad', undefined, 0, 400);
    await request('GET', '/teams?userId=x', undefined, 0, 400);
    await request('POST', route + '/members', { email: `${tag}-1@example.invalid` }, 0, 200);
    await request('POST', route + '/members', { email: `${tag}-1@example.invalid` }, 0, 409);
    await request('POST', route + '/members', { email: `${tag}-2@example.invalid` }, 0, 409);
    await request('POST', route + '/members', { email: 'absent@example.invalid' }, 0, 404);
    await request('POST', route + '/members', { email: `${tag}-3@example.invalid` }, 1, 403);
    await request('DELETE', route + '/members/' + users[0], undefined, 0, 409);
    const input = { title: 'Past deadline', assigneeId: String(users[1]), dueDate: '2020-01-01T00:00:00Z' };
    await request('POST', tasks, input, 1, 403);
    for (const invalid of [{ ...input, teamId: b._id }, { ...input, status: 'bad' }, { ...input, assigneeId: String(users[2]) }, { ...input, dueDate: 'bad' }, { title: 'No assignee' }]) await request('POST', tasks, invalid, 0, 400);
    const task = await request('POST', tasks, input, 0, 201); assert.equal(task.status, 'todo'); assert.equal(task.description, '');
    await request('PATCH', `${tasks}/${task._id}`, { title: 'Forbidden' }, 1, 403);
    await request('DELETE', `${tasks}/${task._id}`, undefined, 1, 403);
    await request('PATCH', `${tasks}/bad/status`, { status: 'done' }, 0, 400);
    await request('PATCH', `${tasks}/${task._id}`, { dueDate: '2026-02-30T00:00:00Z' }, 0, 400);
    await request('PATCH', `${tasks}/${task._id}/status`, { status: 'done', title: 'Forbidden' }, 1, 400);
    await request('POST', route + '/members', { email: `${tag}-3@example.invalid` }, 0, 200);
    await request('PATCH', `${tasks}/${task._id}/status`, { status: 'done' }, 3, 403);
    await request('PATCH', `${tasks}/${task._id}/status`, { status: 'done' }, 1, 200);
    await request('DELETE', route + '/members/' + users[1], undefined, 0, 409);
    await request('PATCH', `/teams/${b._id}/tasks/${task._id}/status`, { status: 'done' }, 2, 404);
    await request('PATCH', `${tasks}/${task._id}`, { assigneeId: String(users[0]), title: 'Reassigned' }, 0, 200);
    await request('DELETE', route + '/members/' + users[1], undefined, 0, 200);
    await request('PATCH', `${tasks}/${task._id}/status`, { status: 'todo' }, 1, 404);
    assert.equal((await request('GET', tasks, undefined, 0, 200))[0].title, 'Reassigned');
    await request('DELETE', `${tasks}/${task._id}`, undefined, 0, 200);
    assert.deepEqual(await request('GET', tasks, undefined, 0, 200), []);
    // Competing creates: the unique multikey index must allow only one winner.
    const results = await Promise.allSettled([0, 1].map(() => Team.create({ name: 'Race', hackathonId: hacks[1], leaderId: users[1], memberIds: [users[1]] })));
    assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
    assert.equal(results.find(r => r.status === 'rejected').reason.code, 11000);
    const raceTeam = results.find(r => r.status === 'fulfilled').value; teams.push(raceTeam._id);
    // Removing a member concurrently with assignment cannot leave a dangling assignee.
    await request('POST', route + '/members', { email: `${tag}-1@example.invalid` }, 0, 200);
    const concurrent = await Promise.all([
      fetch(root + tasks, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[0]}` }, body: JSON.stringify(input) }),
      fetch(root + route + '/members/' + users[1], { method: 'DELETE', headers: { Authorization: `Bearer ${tokens[0]}` } }),
    ]);
    assert.ok(concurrent[0].status === 201 || concurrent[0].status === 400);
    assert.ok(concurrent[1].status === 200 || concurrent[1].status === 409);
    const current = await Team.findById(a._id), assigned = await Task.find({ teamId: a._id });
    assert.ok(assigned.every(task => current.memberIds.some(m => m.equals(task.assigneeId))));
    await Hackathon.updateOne({ _id: hacks[0] }, { archived: true });
    await request('POST', '/teams', { name: 'Archived', hackathonId: String(hacks[0]) }, 3, 404);
    assert.equal((await request('GET', route, undefined, 0, 200)).hackathon.archived, true);
    assert.equal((await request('GET', '/teams', undefined, 4, 200)).length, 0);
    console.log(`PASS ${passed} Team/Task HTTP/Atlas checks + unique-create race + assignment/removal race.`);
  } catch (error) { console.error('FAIL Team/Task:', error.name, typeof error.code === 'number' ? error.code : '', error instanceof assert.AssertionError ? error.message : 'Database/application operation failed'); process.exitCode = 1; }
  finally {
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === 'hackathonhub_auth_test') {
      // Restrict cleanup to fixture hackathons/users, including successful writes before an assertion.
      const owned = await Team.find({ hackathonId: { $in: hacks }, leaderId: { $in: users } }).select('_id');
      await Task.deleteMany({ teamId: { $in: owned.map(t => t._id) } });
      await Team.deleteMany({ _id: { $in: owned.map(t => t._id) } });
      await Hackathon.deleteMany({ _id: { $in: hacks } }); await User.deleteMany({ _id: { $in: users } });
      console.log('PASS owned fixture cleanup.');
    }
    await mongoose.disconnect();
  }
}
run();
