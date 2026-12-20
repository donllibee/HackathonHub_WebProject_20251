const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const path = require('node:path');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const User = require('../src/models/User'), Hackathon = require('../src/models/Hackathon');
const Registration = require('../src/models/Registration'), Team = require('../src/models/Team'), Task = require('../src/models/Task');
async function run() {
  const users = [], hacks = [], teams = []; let server, passed = 0;
  const tag = randomBytes(8).toString('hex'); process.env.JWT_SECRET = randomBytes(48).toString('hex');
  try {
    await mongoose.connect(require('../src/config/env')().mongodbUri, { dbName: 'hackathonhub_auth_test', serverSelectionTimeoutMS: 5000 });
    await Promise.all([Registration.init(), Team.init(), Task.init()]);
    for (let i = 0; i < 3; i++) {
      const _id = new mongoose.Types.ObjectId(); users.push(_id);
      await User.create({ _id, name: 'Phase5 fixture', email: `${tag}-${i}@example.invalid`, passwordHash: 'fixture-no-login', role: i === 2 ? 'admin' : 'user' });
    }
    const now = Date.now();
    for (let i = 0; i < 9; i++) {
      const _id = new mongoose.Types.ObjectId(); hacks.push(_id);
      await Hackathon.create({ ...require('./seed-hackathons').demoRecords()[0], _id, title: `Phase5 ${i}`, registrationDeadline: new Date(now + (i + 1) * 86400000), startDate: new Date(now + 20 * 86400000), endDate: null });
    }
    const tokens = users.map(userId => jwt.sign({ userId: String(userId) }, process.env.JWT_SECRET, { expiresIn: '1h' }));
    server = require('../src/app')({ clientOrigin: 'http://localhost:5173' }).listen(0, '127.0.0.1'); await once(server, 'listening');
    const root = `http://127.0.0.1:${server.address().port}/api`;
    async function request(method, route, body, who, expected) {
      const response = await fetch(root + route, { method, headers: { 'Content-Type': 'application/json', ...(who !== null ? { Authorization: `Bearer ${tokens[who]}` } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      assert.equal(response.status, expected, `${method} ${route}`); const result = await response.json();
      assert.deepEqual(Object.keys(result), [expected >= 400 ? 'message' : 'data']);
      assert.ok(!/passwordHash|__v|stack/.test(JSON.stringify(result))); passed++; return result.data;
    }
    for (const route of ['/registrations', '/dashboard']) await request('GET', route, undefined, null, 401);
    await request('POST', '/registrations', { hackathonId: String(hacks[0]) }, null, 401);
    assert.deepEqual(await request('GET', '/dashboard', undefined, 0, 200), { savedCount: 0, registeredCount: 0, assignedCount: 0, doneCount: 0, upcomingDeadlines: [], recentTasks: [] });
    assert.deepEqual(await request('GET', '/registrations', undefined, 0, 200), []);
    for (const body of [{}, { hackathonId: 'bad' }, { hackathonId: String(hacks[0]), userId: String(users[1]) }, { hackathonId: { $ne: null } }, []]) await request('POST', '/registrations', body, 0, 400);
    await request('POST', '/registrations', { hackathonId: String(new mongoose.Types.ObjectId()) }, 0, 404);
    for (const route of ['/registrations?userId=x', '/dashboard?userId=x']) await request('GET', route, undefined, 0, 400);
    const saved = await request('POST', '/registrations', { hackathonId: String(hacks[0]) }, 0, 201);
    assert.equal(saved.status, 'saved'); assert.equal(saved.userId, String(users[0])); assert.equal(saved.hackathon._id, String(hacks[0]));
    assert.deepEqual(Object.keys(saved.hackathon).sort(), ['_id', 'title', 'archived', 'registrationDeadline', 'startDate', 'registrationUrl'].sort());
    await request('POST', '/registrations', { hackathonId: String(hacks[0]) }, 0, 409);
    await request('POST', '/registrations', { hackathonId: String(hacks[0]) }, 1, 201);
    const route = `/registrations/${saved._id}`;
    for (const who of [1, 2]) {
      await request('PATCH', route, { status: 'registered' }, who, 404);
      await request('DELETE', route, undefined, who, 404);
    }
    for (const body of [{}, { status: 'preparing' }, { status: 'bad' }, { status: 'saved', userId: String(users[1]) }, { status: null }, { status: ['saved'] }]) await request('PATCH', route, body, 0, 400);
    await request('PATCH', '/registrations/bad', { status: 'saved' }, 0, 400);
    await request('DELETE', '/registrations/bad', undefined, 0, 400);
    await request('PATCH', `/registrations/${new mongoose.Types.ObjectId()}`, { status: 'saved' }, 0, 404);
    for (const status of ['saved', 'registered', 'saved', 'registered']) assert.equal((await request('PATCH', route, { status }, 0, 200)).status, status);
    assert.equal((await Registration.findById(saved._id)).status, 'registered');
    const race = await Promise.all([0, 1].map(() => fetch(root + '/registrations', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[0]}` }, body: JSON.stringify({ hackathonId: String(hacks[1]) }) })));
    assert.deepEqual(race.map(r => r.status).sort(), [201, 409]); passed++;
    for (let i = 2; i < 9; i++) await request('POST', '/registrations', { hackathonId: String(hacks[i]) }, 0, 201);
    await Hackathon.updateOne({ _id: hacks[2] }, { archived: true });
    await Hackathon.updateOne({ _id: hacks[3] }, { registrationDeadline: new Date(now - 86400000) });
    await request('POST', '/registrations', { hackathonId: String(hacks[2]) }, 2, 404);
    await request('GET', `/hackathons/${hacks[2]}`, undefined, 0, 404);
    const archived = (await request('GET', '/registrations', undefined, 0, 200)).find(r => r.hackathonId === String(hacks[2]));
    assert.equal(archived.hackathon.archived, true);
    await request('PATCH', `/registrations/${archived._id}`, { status: 'saved' }, 0, 200);
    for (let i = 0; i < 2; i++) {
      const _id = new mongoose.Types.ObjectId(); teams.push(_id);
      await Team.create({ _id, name: `Phase5 team ${i}`, hackathonId: hacks[i], leaderId: users[i], memberIds: [users[i]] });
    }
    const taskIds = [];
    for (let i = 0; i < 8; i++) {
      const task = await Task.create({ title: `Task ${i}`, teamId: teams[0], assigneeId: users[0], dueDate: new Date(now + (i - 2) * 3600000), status: i === 7 ? 'done' : 'todo' });
      taskIds.push(task._id);
    }
    // Deliberately stale assignment: never expose it when the assignee is outside the team.
    await Task.create({ title: 'Private stale task', teamId: teams[1], assigneeId: users[0], dueDate: new Date(now - 999999) });
    await Task.create({ title: 'Other assignee', teamId: teams[0], assigneeId: users[1], dueDate: new Date(now - 999999) });
    const dashboard = await request('GET', '/dashboard', undefined, 0, 200);
    assert.deepEqual([dashboard.savedCount, dashboard.registeredCount, dashboard.assignedCount, dashboard.doneCount], [9, 1, 8, 1]);
    assert.equal(dashboard.upcomingDeadlines.length, 5); assert.equal(dashboard.recentTasks.length, 5);
    assert.deepEqual(dashboard.upcomingDeadlines.map(d => d._id), taskIds.slice(0, 5).map(String));
    assert.ok(new Date(dashboard.upcomingDeadlines[0].dueDate) < new Date());
    assert.ok(dashboard.recentTasks.every(t => t.teamId === String(teams[0]) && t.team.name === 'Phase5 team 0'));
    assert.ok(dashboard.recentTasks.every((t, i, all) => !i || t.updatedAt <= all[i - 1].updatedAt));
    assert.deepEqual(await request('GET', '/dashboard', undefined, 0, 200), dashboard);
    const admin = await request('GET', '/dashboard', undefined, 2, 200); assert.equal(admin.assignedCount, 0); assert.equal(admin.savedCount, 0);
    // Complete tasks, exposing the Hackathon deadline half of the merged list.
    await Task.updateMany({ _id: { $in: taskIds } }, { status: 'done' });
    const hackDeadlines = (await request('GET', '/dashboard', undefined, 0, 200)).upcomingDeadlines;
    assert.deepEqual(hackDeadlines.map(d => d._id), [1, 4, 5, 6, 7].map(i => String(hacks[i])));
    assert.ok(hackDeadlines.every(d => d.type === 'hackathon'));
    // Mixed sources and identical deadlines: merge first, then sort and limit.
    await Task.updateOne({ _id: taskIds[0] }, { status: 'todo', dueDate: new Date(now + 3 * 86400000) });
    await Task.updateOne({ _id: taskIds[1] }, { status: 'todo', dueDate: new Date(now + 5 * 86400000) });
    const mixed = (await request('GET', '/dashboard', undefined, 0, 200)).upcomingDeadlines;
    assert.deepEqual(mixed.map(d => d._id), [hacks[1], taskIds[0], hacks[4], taskIds[1], hacks[5]].map(String));
    const recentExpected = await Task.find({ _id: { $in: taskIds } }).sort({ updatedAt: -1, _id: 1 }).limit(5);
    assert.deepEqual((await request('GET', '/dashboard', undefined, 0, 200)).recentTasks.map(t => t._id), recentExpected.map(t => String(t._id)));
    const list = await request('GET', '/registrations', undefined, 0, 200);
    const listExpected = await Registration.find({ userId: users[0] }).sort({ createdAt: -1, _id: -1 });
    assert.deepEqual(list.map(r => r._id), listExpected.map(r => String(r._id)));
    await request('POST', '/registrations', { hackathonId: String(hacks[3]) }, 2, 201);
    await request('DELETE', route, undefined, 0, 200);
    await request('DELETE', route, undefined, 0, 404);
    assert.equal(await Registration.countDocuments({ _id: saved._id }), 0);
    assert.equal((await request('GET', '/dashboard', undefined, 0, 200)).savedCount, 8);
    console.log(`PASS ${passed} Registration/Dashboard HTTP/Atlas checks, ownership/admin isolation, duplicate race, persistence, deadline/recent ordering and limits.`);
  } catch (error) {
    console.error('FAIL Phase5:', error.name, typeof error.code === 'number' ? error.code : '', error instanceof assert.AssertionError ? error.message : 'Database/application operation failed'); process.exitCode = 1;
  } finally {
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === 'hackathonhub_auth_test') {
      await Task.deleteMany({ teamId: { $in: teams } }); await Team.deleteMany({ _id: { $in: teams } });
      await Registration.deleteMany({ userId: { $in: users } }); await Hackathon.deleteMany({ _id: { $in: hacks } }); await User.deleteMany({ _id: { $in: users } });
      console.log('PASS cleanup limited to owned fixtures.');
    }
    await mongoose.disconnect();
  }
}
run();
