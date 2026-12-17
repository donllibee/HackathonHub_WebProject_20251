const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const mongoose = require('mongoose');
require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env'), quiet: true });
const User = require('../src/models/User'), Hackathon = require('../src/models/Hackathon');
const Team = require('../src/models/Team'), Task = require('../src/models/Task'), Registration = require('../src/models/Registration');
async function run() {
  const tag = randomBytes(12).toString('hex'), users = [], hacks = [], teams = [], tokens = [];
  let server, checks = 0;
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  const password = randomBytes(18).toString('hex') + '!A1';
  try {
    await mongoose.connect(require('../src/config/env')().mongodbUri, { dbName: 'hackathonhub_auth_test', serverSelectionTimeoutMS: 5000 });
    await Promise.all([User.init(), Hackathon.init(), Team.init(), Task.init(), Registration.init()]);
    server = require('../src/app')({ clientOrigin: 'http://localhost:5173' }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const root = `http://127.0.0.1:${server.address().port}/api`;
    async function request(method, route, body, who, expected = 200, extra = {}) {
      const r = await fetch(root + route, { method, headers: { 'Content-Type': 'application/json', ...(tokens[who] ? { Authorization: `Bearer ${tokens[who]}` } : {}), ...extra }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      assert.equal(r.status, expected, `${method} ${route}`);
      const json = await r.json();
      assert.deepEqual(Object.keys(json), [expected >= 400 ? 'message' : 'data']);
      assert.ok(!/passwordHash|"stack"/.test(JSON.stringify(json)));
      checks++; return json.data;
    }
    for (let i = 0; i < 4; i++) {
      const email = `${tag}-${i}@example.invalid`;
      const result = await request('POST', '/auth/register', { name: `Integration ${i}`, email, password }, null, 201);
      users.push(result.user._id);
      tokens[i] = (await request('POST', '/auth/login', { email, password }, null)).token;
    }
    // Provision Admin only in the isolated test DB, never through an API role field.
    await User.updateOne({ _id: users[3] }, { role: 'admin' });
    const record = { ...require('./seed-hackathons').demoRecords()[0], title: `Integration ${tag}`, registrationDeadline: '2030-01-01T00:00:00Z', startDate: '2030-01-02T00:00:00Z', endDate: '2030-01-03T00:00:00Z' };
    await request('POST', '/hackathons', record, 0, 403);
    const hack = await request('POST', '/hackathons', record, 3, 201); hacks.push(hack._id);
    assert.equal((await request('GET', `/hackathons?q=${tag}&openOnly=true`, undefined, null)).total, 1);
    await request('GET', `/hackathons/${hack._id}`, undefined, null);
    const saved = await request('POST', '/registrations', { hackathonId: hack._id }, 1, 201);
    await request('PATCH', `/registrations/${saved._id}`, { status: 'preparing' }, 1);
    const team = await request('POST', '/teams', { name: 'Integration team', hackathonId: hack._id }, 0, 201); teams.push(team._id);
    const route = `/teams/${team._id}`;
    await request('POST', `${route}/members`, { email: `${tag}-1@example.invalid` }, 0);
    const task = await request('POST', `${route}/tasks`, { title: 'Integrated task', assigneeId: users[1], dueDate: '2020-01-01T00:00:00Z' }, 0, 201);
    let dash = await request('GET', '/dashboard', undefined, 1);
    assert.deepEqual([dash.savedCount, dash.assignedCount, dash.doneCount], [1, 1, 0]);
    assert.ok(dash.upcomingDeadlines.some(d => d._id === task._id));
    for (const who of [2, 3]) {
      await request('GET', route, undefined, who, 404);
      await request('PATCH', `/registrations/${saved._id}`, { status: 'registered' }, who, 404);
      assert.equal((await request('GET', '/dashboard', undefined, who)).assignedCount, 0);
    }
    await request('PATCH', `${route}/tasks/${task._id}`, { title: 'Forbidden' }, 1, 403);
    await request('PATCH', `${route}/tasks/${task._id}/status`, { status: 'done' }, 1);
    dash = await request('GET', '/dashboard', undefined, 1); assert.equal(dash.doneCount, 1);
    assert.ok(!dash.upcomingDeadlines.some(d => d._id === task._id));
    assert.equal((await Task.findById(task._id)).status, 'done');
    await request('DELETE', `${route}/members/${users[1]}`, undefined, 0, 409);
    await request('PATCH', `${route}/tasks/${task._id}`, { assigneeId: users[0] }, 0);
    await request('DELETE', `${route}/members/${users[1]}`, undefined, 0);
    await request('GET', route, undefined, 1, 404);
    assert.equal((await request('GET', '/dashboard', undefined, 1)).assignedCount, 0);
    await request('DELETE', `/hackathons/${hack._id}`, undefined, 3);
    await request('GET', `/hackathons/${hack._id}`, undefined, null, 404);
    assert.equal((await request('GET', '/registrations', undefined, 1))[0].hackathon.archived, true);
    assert.equal((await request('GET', route, undefined, 0)).hackathon.archived, true);
    assert.equal((await request('GET', '/dashboard', undefined, 1)).upcomingDeadlines.length, 0);
    await request('PATCH', `/registrations/${saved._id}`, { status: 'registered' }, 1);
    assert.equal((await request('GET', '/dashboard', undefined, 1)).registeredCount, 1);
    await request('DELETE', `/registrations/${saved._id}`, undefined, 1);
    assert.equal((await request('GET', '/dashboard', undefined, 1)).savedCount, 0);
    for (const route of ['/teams', '/registrations', '/dashboard', '/auth/me']) await request('GET', route, undefined, null, 401);
    await request('GET', '/dashboard', undefined, 1, 403, { Origin: 'https://untrusted.invalid' });
    const preflight = await fetch(root + '/teams', { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
    assert.equal(preflight.status, 204); assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:5173'); checks++;
    await request('PATCH', '/auth/me', { role: 'admin' }, 1, 400);
    await request('GET', '/teams?userId=other', undefined, 0, 400);
    assert.equal(await Registration.countDocuments({ userId: users[1] }), 0);
    console.log(`PASS ${checks} cross-module HTTP/Atlas checks (T01–T07), persistence, membership revocation, archived summaries and CORS.`);
  } catch (e) {
    console.error('FAIL integration:', e instanceof assert.AssertionError ? e.message : e.name);
    process.exitCode = 1;
  } finally {
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === 'hackathonhub_auth_test') {
      await Task.deleteMany({ teamId: { $in: teams } }); await Team.deleteMany({ _id: { $in: teams } });
      await Registration.deleteMany({ userId: { $in: users } }); await Hackathon.deleteMany({ _id: { $in: hacks } });
      // Include an HTTP-created user if an assertion failed before its ID was collected.
      await User.deleteMany({ email: { $in: [0, 1, 2, 3].map(i => `${tag}-${i}@example.invalid`) } });
      assert.equal(await User.countDocuments({ _id: { $in: users } }), 0);
      assert.equal(await Team.countDocuments({ _id: { $in: teams } }), 0);
      console.log('PASS cleanup owned fixtures only.');
    }
    await mongoose.disconnect();
  }
}
run();
