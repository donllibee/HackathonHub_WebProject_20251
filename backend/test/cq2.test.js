const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const Hackathon = require('../src/models/Hackathon');
const Team = require('../src/models/Team');
const User = require('../src/models/User');
const { tokenFor } = require('../src/utils/auth');
const { EventEmitter } = require('node:events');
const { startServer } = require('../src/server');
const Registration = require('../src/models/Registration');

test('CQ1-04/08 configuration and every invariant index are ready before listen; index failure stops startup', async () => {
  const models = ['User', 'Registration', 'Hackathon', 'AuthRateLimit', 'Team', 'TeamJoinRequest'].map(name => require(`../src/models/${name}`));
  const originals = models.map(model => model.init);
  const env = { MONGODB_URI: 'mongodb://127.0.0.1:1/cq2_test', CLIENT_ORIGIN: 'http://localhost:5173',
    JWT_SECRET: randomBytes(32).toString('hex'), AUTH_RATE_KEY_SECRET: randomBytes(32).toString('hex') };
  let connected = false;
  for (const secret of ['', 'short']) {
    await assert.rejects(startServer({ env: { ...env, AUTH_RATE_KEY_SECRET: secret }, connect: async () => { connected = true; } }), /AUTH_RATE_KEY_SECRET/);
    assert.equal(connected, false);
  }
  const initialized = []; let release, listened = false;
  const teamReady = new Promise(resolve => { release = resolve; });
  try {
    for (const model of models) model.init = async () => { initialized.push(model.modelName); if (model === Team) await teamReady; };
    const server = new EventEmitter();
    const makeApp = () => ({ listen(port, done) { listened = true; queueMicrotask(done); return server; } });
    const starting = startServer({ env, connect: async () => {}, makeApp });
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(initialized.sort(), models.map(model => model.modelName).sort()); assert.equal(listened, false);
    release(); assert.equal(await starting, server); assert.equal(listened, true);
    listened = false;
    for (const failed of [Team, models.find(model => model.modelName === 'TeamJoinRequest')]) {
      const good = failed.init; failed.init = async () => { throw new Error('index readiness failed'); };
      await assert.rejects(startServer({ env, connect: async () => {}, makeApp }), /index readiness failed/);
      assert.equal(listened, false); failed.init = good;
    }
  } finally { models.forEach((model, index) => { model.init = originals[index]; }); }
});

test('CQ1-09 Saved batching: 0/1/N reads, stable ordering/owner/projection, archived/null and legacy status', async () => {
  const originals = [Registration.find, Hackathon.find, Hackathon.findById];
  const controller = require('../src/controllers/registration.controller');
  try {
    for (const size of [0, 1, 5]) {
      let reads = 0;
      const rows = Array.from({ length: size }, (_, index) => ({ _id: `r${index}`, hackathonId: `h${index % 3}`, status: index === 1 ? 'registered' : 'preparing',
        toJSON() { return { _id: this._id, userId: 'owner', hackathonId: this.hackathonId, status: this.status }; } }));
      const hackathons = [{ _id: 'h0', title: 'Archived', archived: true }, { _id: 'h1', title: 'Active', archived: false }];
      Registration.find = filter => {
        reads++; assert.deepEqual(filter, { userId: 'owner' });
        return { sort(order) { assert.deepEqual(order, { createdAt: -1, _id: -1 }); return Promise.resolve(rows); } };
      };
      Hackathon.findById = () => assert.fail('list must not fetch per registration');
      Hackathon.find = filter => {
        reads++; assert.deepEqual(filter, { _id: { $in: [...new Set(rows.map(row => row.hackathonId))] } });
        return { select(projection) {
          assert.equal(projection, '_id title archived registrationDeadline startDate registrationUrl');
          return { lean: async () => hackathons };
        } };
      };
      let result;
      await controller.list({ user: { _id: 'owner' } }, { json(value) { result = value; } });
      assert.equal(reads, size ? 2 : 1);
      assert.deepEqual(result, { data: rows.map(row => ({ ...row.toJSON(), status: row.status === 'registered' ? 'registered' : 'saved', hackathon: hackathons.find(h => h._id === row.hackathonId) || null })) });
    }
  } finally { [Registration.find, Hackathon.find, Hackathon.findById] = originals; }
});

test('CQ1-05 public teams: guest/auth missing/archived404, bad ID400, active200, internal500, CORS403 (HTTP/model doubles)', async () => {
  const originals = [Hackathon.exists, Team.find, Team.exists, User.findById];
  const secret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  const viewer = { _id: '507f1f77bcf86cd799439011', role: 'admin', authVersion: 0 };
  let active = false, broken = false, server;
  try {
    User.findById = async () => viewer;
    Hackathon.exists = async filter => {
      assert.equal(filter.archived, false);
      if (broken) throw new Error('private database failure');
      return active ? { _id: filter._id } : null;
    };
    Team.find = filter => {
      assert.equal(filter.visibility, 'public');
      return { select() { return this; }, sort() { return this; }, lean: async () => [] };
    };
    Team.exists = async () => null;
    server = require('../src/app')({ clientOrigin: 'http://localhost:5173', recoveryConfig: null, emailChangeConfig: null,
      authSecurityConfig: { keySecret: randomBytes(32).toString('hex'), trustProxy: false } }).listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const url = `http://127.0.0.1:${server.address().port}/api/hackathons`;
    for (const headers of [{}, { Authorization: `Bearer ${tokenFor(viewer)}` }]) {
      // exists:false represents both missing and archived; real DB cases run separately.
      let response = await fetch(`${url}/${viewer._id}/public-teams`, { headers });
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { message: 'Không tìm thấy Hackathon.' });
      response = await fetch(`${url}/invalid/public-teams`, { headers });
      assert.equal(response.status, 400);
      active = true;
      response = await fetch(`${url}/${viewer._id}/public-teams`, { headers });
      assert.equal(response.status, 200); assert.deepEqual(await response.json(), { data: [] });
      broken = true;
      response = await fetch(`${url}/${viewer._id}/public-teams`, { headers });
      assert.equal(response.status, 500); assert.deepEqual(await response.json(), { message: 'Lỗi máy chủ.' });
      broken = false; active = false;
    }
    const response = await fetch(`${url}/${viewer._id}/public-teams`, { headers: { Origin: 'https://rejected.test' } });
    assert.equal(response.status, 403); assert.deepEqual(await response.json(), { message: 'Origin không được phép.' });
  } finally {
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    [Hackathon.exists, Team.find, Team.exists, User.findById] = originals;
    if (secret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = secret;
  }
});
