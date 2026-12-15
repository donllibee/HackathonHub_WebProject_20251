// Explicit Atlas integration tests: dedicated test database, unique emails; remove only created users.
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const path = require('node:path');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const User = require('../src/models/User');
const { authenticate, requireAdmin } = require('../src/middleware/auth');
const seedAdmin = require('./seed-admin');
async function run() {
  let server; const ids = []; let passed = 0; let stage = 'connect-test-database';
  const dbName = 'hackathonhub_auth_test';
  const suffix = randomBytes(8).toString('hex');
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  try {
    await mongoose.connect(require('../src/config/env')().mongodbUri, { dbName, serverSelectionTimeoutMS: 5000 });
    assert.equal(mongoose.connection.name, dbName);
    stage = 'create-user-index'; await User.init(); stage = 'HTTP-tests';
    const app = require('../src/app')({ clientOrigin: 'http://localhost:5173' });
    // Test-only RBAC endpoint; never mounted in production app.
    // Mount test-only RBAC before the production app's terminal 404 handler.
    const express = require('express'); const wrapper = express();
    wrapper.get('/test/admin', authenticate, requireAdmin, (req, res) => res.json({ data: true }));
    wrapper.use(app);
    server = wrapper.listen(0, '127.0.0.1'); await once(server, 'listening');
    const root = `http://127.0.0.1:${server.address().port}`;
    async function request(method, route, body, token, expected) {
      const headers = { 'Content-Type': 'application/json' }; if (token) headers.Authorization = 'Bearer ' + token;
      const response = await fetch(root + route, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) });
      assert.equal(response.status, expected);
      const data = await response.json(); assert.equal(JSON.stringify(data).includes('passwordHash'), false);
      passed++; return data.data;
    }
    const password = 'Auth-test-password-2026';
    const email = `student-${suffix}@example.invalid`;
    await request('POST', '/api/auth/register', { name: 'Student', email, password, role: 'admin' }, null, 400);
    await request('POST', '/api/auth/register', { name: ' ', email, password }, null, 400);
    await request('POST', '/api/auth/register', { name: 'Student', email: 'bad', password }, null, 400);
    await request('POST', '/api/auth/register', { name: 'Student', email, password: 'short' }, null, 400);
    await request('POST', '/api/auth/register', { name: 'Student', email, password: '界'.repeat(25) }, null, 400);
    const registered = await request('POST', '/api/auth/register', { name: 'Student', email: ` STUDENT-${suffix}@example.invalid `, password }, null, 201);
    ids.push(registered.user._id); assert.equal(registered.user.role, 'user'); assert.equal(registered.user.email, email);
    const stored = await User.findById(registered.user._id).select('+passwordHash');
    assert.notEqual(stored.passwordHash, password); assert.equal(await bcrypt.compare(password, stored.passwordHash), true); passed++;
    await request('POST', '/api/auth/register', { name: 'Duplicate', email, password }, null, 409);
    await request('POST', '/api/auth/login', { email, password: 'wrong-password' }, null, 401);
    await request('POST', '/api/auth/login', { email: 'absent@example.invalid', password }, null, 401);
    const logged = await request('POST', '/api/auth/login', { email, password }, null, 200);
    assert.equal(jwt.decode(logged.token).exp - jwt.decode(logged.token).iat, 7200);
    await request('GET', '/api/auth/me', null, null, 401);
    await request('GET', '/api/auth/me', null, 'invalid', 401);
    await request('GET', '/api/auth/me', null, jwt.sign({ userId: stored.id }, process.env.JWT_SECRET, { expiresIn: -1 }), 401);
    await request('GET', '/api/auth/me', null, jwt.sign({ userId: stored.id }, 'another-secret'), 401);
    await request('GET', '/api/auth/me', null, logged.token, 200);
    await request('PATCH', '/api/auth/me', { name: 'Updated' }, logged.token, 200);
    assert.equal((await User.findById(stored.id)).name, 'Updated');
    await request('PATCH', '/api/auth/me', { name: 'Updated', role: 'admin' }, logged.token, 400);
    await request('PATCH', '/api/auth/me', { name: 'Updated', email: 'other@example.invalid' }, logged.token, 400);
    await request('GET', '/test/admin', null, logged.token, 403);
    const admin = await seedAdmin({ ADMIN_NAME: 'Test Admin', ADMIN_EMAIL: `admin-${suffix}@example.invalid`, ADMIN_PASSWORD: password }); ids.push(admin.id);
    const adminLogin = await request('POST', '/api/auth/login', { email: admin.email, password }, null, 200);
    await request('GET', '/test/admin', null, adminLogin.token, 200);
    await assert.rejects(seedAdmin({ ADMIN_NAME: 'Overwrite', ADMIN_EMAIL: email, ADMIN_PASSWORD: password }));
    assert.equal((await User.findById(stored.id)).role, 'user'); passed++;
    // Role is fetched from DB rather than trusting a stale or forged role claim.
    const forgedRole = jwt.sign({ userId: stored.id, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '2h' });
    await request('GET', '/test/admin', null, forgedRole, 403);
    await User.deleteOne({ _id: stored.id });
    await request('GET', '/api/auth/me', null, logged.token, 401);
    console.log(`PASS ${passed} Auth integration checks: registration/login/profile/JWT/RBAC/admin seed on isolated Atlas database.`);
  } catch (error) { console.error('FAIL Auth integration:', stage, error.name, typeof error.code === 'number' ? error.code : '', typeof error.actual === 'number' ? `HTTP actual=${error.actual} expected=${error.expected}` : ''); process.exitCode = 1; }
  finally {
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName && ids.length) {
      await User.deleteMany({ _id: { $in: ids } });
      assert.equal(await User.countDocuments({ _id: { $in: ids } }), 0);
      console.log('PASS integration cleanup: no owned users remain.');
    }
    await mongoose.disconnect();
  }
}
run();
