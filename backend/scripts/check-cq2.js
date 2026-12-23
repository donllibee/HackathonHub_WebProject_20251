// Dedicated disposable loopback replica set only. No dotenv, scheduler or provider calls.
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');

async function run() {
  const uri = process.env.CQ2_TEST_URI;
  if (!/^mongodb:\/\/127\.0\.0\.1:\d+\/hackathonhub_cq2_test_[a-z0-9_]+\?replicaSet=cq2$/.test(uri || '')) {
    throw new Error('CQ2_TEST_URI must specify a dedicated loopback CQ2 replica set and test database.');
  }
  // Check emptiness before importing models (automatic initialization can create collections).
  const preflight = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  let ownsDatabase = false, server, duplicateConnection;
  let checks = 0;
  const check = (actual, expected) => { assert.deepEqual(actual, expected); checks++; };
  try {
    await preflight.connect();
    assert.equal((await preflight.db().listCollections().toArray()).length, 0, 'Refusing a reused database');
    ownsDatabase = true;
    await preflight.close();
    const User = require('../src/models/User'), Hackathon = require('../src/models/Hackathon');
    const Registration = require('../src/models/Registration'), Team = require('../src/models/Team');
    const JoinRequest = require('../src/models/TeamJoinRequest');
    const env = { MONGODB_URI: uri, PORT: '5000', CLIENT_ORIGIN: 'http://localhost:5173',
      JWT_SECRET: randomBytes(48).toString('hex'), AUTH_RATE_KEY_SECRET: randomBytes(48).toString('hex') };
    process.env.JWT_SECRET = env.JWT_SECRET;
    server = await require('../src/server').startServer({ env,
      connect: value => mongoose.connect(value, { monitorCommands: true, serverSelectionTimeoutMS: 10000 }),
      makeApp: options => {
        const app = require('../src/app')(options);
        return { listen: (port, done) => app.listen(0, '127.0.0.1', done) };
      } });
    for (const [Model, key] of [[Team, { hackathonId: 1, memberIds: 1 }], [JoinRequest, { teamId: 1, userId: 1 }]]) {
      const index = (await Model.collection.indexes()).find(row => JSON.stringify(row.key) === JSON.stringify(key));
      check(index?.unique, true);
      if (Model === JoinRequest) check(index.partialFilterExpression, { status: 'pending' });
    }
    const users = await User.create(['Owner', 'Outsider'].map((name, i) => ({ name, email: `cq2-${i}@example.invalid`,
      passwordHash: 'test-fixture-no-login', role: i ? 'admin' : 'user', onboardingCompleted: true })));
    const tokens = users.map(user => require('../src/utils/auth').tokenFor(user));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function request(path, { user = 0, method = 'GET', body } = {}) {
      const response = await fetch(base + path, { method, headers: { ...(user === null ? {} : { Authorization: `Bearer ${tokens[user]}` }),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      return { status: response.status, value: await response.json() };
    }
    const domainReads = [];
    const listener = event => { if (['registrations', 'hackathons'].includes(event.command.find)) domainReads.push(event.command.find); };
    const client = mongoose.connection.getClient(); client.on('commandStarted', listener);
    async function list(expectedCount, expectedReads) {
      domainReads.length = 0;
      const result = await request('/registrations');
      check(result.status, 200); check(result.value.data.length, expectedCount); check(domainReads.length, expectedReads);
      return result.value.data;
    }
    await list(0, 1);
    const fixture = i => ({ title: `CQ2 event ${i}`, organizer: 'Test', topic: 'Web', description: 'Isolated test', format: 'online', location: 'Online',
      registrationUrl: 'https://example.invalid/register', registrationDeadline: '2027-01-01T00:00:00Z', startDate: '2027-01-02T00:00:00Z', archived: i === 3 });
    const hackathons = await Hackathon.create(Array.from({ length: 4 }, (_, i) => fixture(i)));
    const created = await request('/registrations', { method: 'POST', body: { hackathonId: String(hackathons[0]._id) } });
    check(created.status, 201); check(created.value.data.hackathon.title, hackathons[0].title);
    await list(1, 2);
    const missing = new mongoose.Types.ObjectId();
    await Registration.collection.insertMany([...hackathons.slice(1).map(h => h._id), missing].map((hackathonId, i) => ({
      userId: users[0]._id, hackathonId, status: i === 0 ? 'preparing' : 'registered', createdAt: new Date(2030000000000 + i), updatedAt: new Date() })));
    await Registration.create({ userId: users[1]._id, hackathonId: hackathons[0]._id });
    const items = await list(5, 2);
    check(items.map(row => row.hackathonId), [String(missing), ...hackathons.slice(1).reverse().map(h => String(h._id)), String(hackathons[0]._id)]);
    check(items.every(row => row.userId === String(users[0]._id)), true);
    check(items[0].hackathon, null); check(items[1].hackathon.archived, true); check(items[3].status, 'saved');
    check(Object.keys(items[2].hackathon).sort(), ['_id', 'title', 'archived', 'registrationDeadline', 'startDate', 'registrationUrl'].sort());
    check((await request('/registrations', { method: 'POST', body: { hackathonId: String(hackathons[0]._id) } })).status, 409);
    check((await request(`/registrations/${created.value.data._id}`, { user: 1, method: 'PATCH', body: { status: 'registered' } })).status, 404);
    const updated = await request(`/registrations/${created.value.data._id}`, { method: 'PATCH', body: { status: 'registered' } });
    check(updated.status, 200); check(updated.value.data.status, 'registered'); check(updated.value.data.hackathon.title, hackathons[0].title);
    const team = await Team.create({ name: 'Public', hackathonId: hackathons[0]._id, leaderId: users[0]._id, memberIds: [users[0]._id], visibility: 'public' });
    await Team.create({ name: 'Private', hackathonId: hackathons[0]._id, leaderId: users[1]._id, memberIds: [users[1]._id], visibility: 'private' });
    for (const user of [null, 0, 1]) {
      for (const id of [missing, hackathons[3]._id]) {
        const result = await request(`/hackathons/${id}/public-teams`, { user });
        check(result.status, 404); check(result.value, { message: 'Không tìm thấy Hackathon.' });
      }
      const result = await request(`/hackathons/${hackathons[0]._id}/public-teams`, { user });
      check(result.status, 200); check(result.value.data.map(row => row.name), ['Public']);
      check(JSON.stringify(result.value).includes('inviteCode'), false);
    }
    check((await request(`/teams/${team._id}`, { user: 1 })).status, 404); // Admin cannot bypass membership.
    await assert.rejects(Team.create({ name: 'Duplicate', hackathonId: hackathons[0]._id, leaderId: users[0]._id, memberIds: [users[0]._id] }), { code: 11000 }); checks++;
    await JoinRequest.create({ teamId: team._id, userId: users[1]._id, status: 'pending' });
    await assert.rejects(JoinRequest.create({ teamId: team._id, userId: users[1]._id, status: 'pending' }), { code: 11000 }); checks++;
    client.off('commandStarted', listener);
    check((await request(`/registrations/${created.value.data._id}`, { method: 'DELETE' })).value, { data: null });

    // Legacy duplicate index build on a new collection in this same owned disposable database.
    duplicateConnection = mongoose.connection.useDb(mongoose.connection.name, { useCache: true });
    const legacySchema = Team.schema.clone(); legacySchema.set('autoIndex', false); legacySchema.set('autoCreate', false);
    const LegacyTeam = duplicateConnection.model('CQ2LegacyTeam', legacySchema, 'cq2_legacy_teams');
    await LegacyTeam.collection.insertMany([0, 1].map(() => ({ hackathonId: hackathons[0]._id, memberIds: [users[0]._id] })));
    await assert.rejects(LegacyTeam.createIndexes(), { code: 11000 }); checks++;
    check(await LegacyTeam.collection.countDocuments(), 2); // Readiness failure never removes duplicate data.
    // Controlled concurrent snapshot reads, real documents and real saves; no production writes.
    const concurrent = await Hackathon.create(fixture(10));
    const findById = Hackathon.findById; let snapshots = 0, release;
    const bothRead = new Promise(resolve => { release = resolve; });
    try {
      Hackathon.findById = async function (...args) {
        const document = await findById.apply(this, args);
        if (++snapshots === 2) release();
        await bothRead; return document;
      };
      const controller = require('../src/controllers/hackathon.controller');
      const response = () => ({ json() {}, status() { return this; } });
      await Promise.all([
        controller.update({ params: { id: String(concurrent._id) }, body: { registrationDeadline: '2027-01-02T00:00:00Z' } }, response()),
        controller.update({ params: { id: String(concurrent._id) }, body: { startDate: '2027-01-01T12:00:00Z' } }, response()),
      ]);
    } finally { Hackathon.findById = findById; }
    const final = await Hackathon.findById(concurrent._id).lean();
    const concurrentDateInvariantViolationReproduced = final.registrationDeadline > final.startDate;
    check(concurrentDateInvariantViolationReproduced, true);
    console.log(JSON.stringify({ kind: 'CQ2 real isolated MongoDB/API', checks, queryReadsAfter: { empty: 1, single: 2, five: 2 },
      concurrentDateInvariantViolationReproduced, latencyMeasured: false }));
  } finally {
    await preflight.close();
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    if (ownsDatabase && mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}
run().catch(error => {
  console.error('CQ2 isolated DB/API check failed.', error.name, error.code || '');
  if (error.name === 'AssertionError') console.error(error.message);
  process.exitCode = 1;
});
