const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');

// Explicit opt-in: a fresh disposable loopback replica set, never dotenv/Atlas.
test('team invitations and public join requests preserve membership, privacy and code validity (real MongoDB/HTTP)',
  { skip: !process.env.TEAM_INVITE_TEST_URI }, async () => {
    const uri = process.env.TEAM_INVITE_TEST_URI;
    assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/hackathonhub_invite_test_[a-z0-9_]+\?replicaSet=invite$/);
    let server, ownsDatabase = false;
    const originalJwt = process.env.JWT_SECRET, originalRateKey = process.env.AUTH_RATE_KEY_SECRET;
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
      assert.equal((await mongoose.connection.db.listCollections().toArray()).length, 0, 'Refusing reused test database');
      ownsDatabase = true;
      process.env.JWT_SECRET = randomBytes(48).toString('hex');
      process.env.AUTH_RATE_KEY_SECRET = randomBytes(48).toString('hex');
      const User = require('../src/models/User'), Team = require('../src/models/Team');
      const Hackathon = require('../src/models/Hackathon'), Request = require('../src/models/TeamJoinRequest');
      await Promise.all([User, Team, Hackathon, Request].map(model => model.init()));
      const users = await User.create(['Leader', 'Member', 'Candidate', 'Admin'].map((name, index) => ({
        name, email: `invite-${randomBytes(8).toString('hex')}@example.invalid`,
        passwordHash: 'unused-fixture-hash', role: index === 3 ? 'admin' : 'user', onboardingCompleted: true,
      })));
      const tokens = users.map(user => require('../src/utils/auth').tokenFor(user));
      server = require('../src/app')({ clientOrigin: 'http://127.0.0.1:5179' }).listen(0, '127.0.0.1');
      await new Promise(resolve => server.once('listening', resolve));
      const base = `http://127.0.0.1:${server.address().port}/api`;
      const request = async (path, method = 'GET', body, user = 0) => {
        const response = await fetch(base + path, { method, headers: {
          ...(user === null ? {} : { Authorization: `Bearer ${tokens[user]}` }),
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
        return { status: response.status, body: await response.json() };
      };
      for (const visibility of ['private', 'public']) {
        const hackathon = await Hackathon.create({ title: `Invite ${visibility}`, organizer: 'Test', topic: 'Web',
          description: 'Disposable fixture', format: 'online', location: 'Online',
          registrationUrl: 'https://example.invalid/register', registrationDeadline: '2030-01-01', startDate: '2030-01-02' });
        const team = await Team.create({ name: 'Invite Team', hackathonId: hackathon._id, leaderId: users[0]._id,
          memberIds: [users[0]._id, users[1]._id], visibility });
        const path = `/teams/${team._id}`, invite = `${path}/invite-code`;
        assert.equal((await request(invite, 'POST', {}, null)).status, 401);
        for (const method of ['GET', 'POST', 'DELETE']) {
          assert.equal((await request(invite, method, method === 'POST' ? {} : undefined, 1)).status, 403);
          assert.equal((await request(invite, method, method === 'POST' ? {} : undefined, 3)).status, 404);
        }
        assert.equal((await request(invite, 'POST', { leaderId: String(users[0]._id) })).status, 400);
        let result = await request(invite, 'POST', {});
        assert.equal(result.status, 200); const oldCode = result.body.data.inviteCode;
        assert.ok(new Date(result.body.data.expiresAt).getTime() > Date.now());
        assert.ok(new Date(result.body.data.expiresAt).getTime() <= Date.now() + 600000);
        const originalHash = (await Team.findById(team._id).select('+inviteCodeHash')).inviteCodeHash;
        result = await request(invite); assert.equal(result.body.data.hasActiveCode, true);
        assert.equal(result.body.data.inviteCode, undefined);
        assert.equal((await request(path)).body.data.inviteCodeHash, undefined);
        // Visibility changes retain the active invitation in both directions.
        const otherVisibility = visibility === 'private' ? 'public' : 'private';
        assert.equal((await request(`${path}/visibility`, 'PATCH', { visibility: otherVisibility })).status, 200);
        assert.equal((await request(invite)).body.data.hasActiveCode, true);
        assert.equal((await request(`${path}/visibility`, 'PATCH', { visibility })).status, 200);
        assert.equal((await Team.findById(team._id).select('+inviteCodeHash')).inviteCodeHash, originalHash);
        result = await request(invite, 'POST', {}); assert.equal(result.status, 200);
        const code = result.body.data.inviteCode;
        assert.notEqual(code, oldCode);
        assert.equal((await request('/teams/join', 'POST', { inviteCode: oldCode }, 2)).status, 404);
        assert.equal((await request('/teams/join', 'POST', { inviteCode: code }, 2)).status, 200);
        assert.equal((await request('/teams/join', 'POST', { inviteCode: code }, 2)).status, 409);
        // Unique membership index still rejects a second team in the same event.
        const other = await Team.create({ name: 'Other Team', hackathonId: hackathon._id,
          leaderId: users[3]._id, memberIds: [users[3]._id], visibility });
        const otherInvite = `/teams/${other._id}/invite-code`;
        const otherCode = (await request(otherInvite, 'POST', {}, 3)).body.data.inviteCode;
        assert.equal((await request('/teams/join', 'POST', { inviteCode: otherCode }, 2)).status, 409);
        assert.equal((await Team.findById(other._id)).memberIds.length, 1);
        assert.equal((await request(invite, 'DELETE')).status, 200);
        assert.equal((await request('/teams/join', 'POST', { inviteCode: code }, 3)).status, 404);
        result = await request(invite, 'POST', {});
        await Team.updateOne({ _id: team._id }, { inviteCodeExpiresAt: new Date(0) });
        assert.equal((await request('/teams/join', 'POST', { inviteCode: result.body.data.inviteCode }, 3)).status, 410);
        assert.equal((await request(invite)).body.data.hasActiveCode, false);
        assert.equal((await request('/teams/join', 'POST', { inviteCode: '' }, 3)).status, 400);

        if (visibility === 'private') {
          const pending = await Request.create({ teamId: team._id, userId: users[3]._id, status: 'pending' });
          assert.equal((await request(`${path}/join-requests`, 'POST', {}, 3)).status, 404);
          assert.equal((await request(`${path}/join-requests`)).status, 409);
          assert.equal((await request(`${path}/join-requests/${pending._id}/review`, 'POST', { decision: 'approve' })).status, 409);
          assert.equal((await Request.findById(pending._id)).status, 'pending');
        } else {
          // Admin remains a regular applicant; use a separate event to avoid its existing team.
          await Team.updateOne({ _id: other._id }, { hackathonId: new mongoose.Types.ObjectId() });
          result = await request(`${path}/join-requests`, 'POST', { message: 'Please join' }, 3);
          assert.equal(result.status, 201); let requestId = result.body.data._id;
          assert.equal((await request(`${path}/join-requests`, 'POST', {}, 3)).status, 409);
          assert.equal((await request(`${path}/join-requests`, 'GET', undefined, 1)).status, 403);
          assert.equal((await request(`${path}/join-requests/${requestId}/review`, 'POST', { decision: 'approve' }, 1)).status, 403);
          assert.equal((await request(`${path}/join-requests`)).body.data.length, 1);
          assert.equal((await request(`/teams/${other._id}/join-requests/${requestId}/review`, 'POST', { decision: 'approve' }, 3)).status, 404);
          assert.equal((await request(`${path}/join-requests/${requestId}/review`, 'POST', { decision: 'reject' })).status, 200);
          assert.equal((await Team.findById(team._id)).memberIds.length, 3);
          result = await request(`${path}/join-requests`, 'POST', {}, 3);
          assert.equal(result.status, 201); requestId = result.body.data._id;
          assert.equal((await request(`${path}/join-requests/${requestId}/review`, 'POST', { decision: 'approve' })).status, 200);
          assert.equal((await Team.findById(team._id)).memberIds.length, 4);
          assert.equal((await request(`${path}/join-requests/${requestId}/review`, 'POST', { decision: 'reject' })).status, 409);
        }
      }
    } finally {
      if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
      if (ownsDatabase) await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
      if (originalJwt === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = originalJwt;
      if (originalRateKey === undefined) delete process.env.AUTH_RATE_KEY_SECRET; else process.env.AUTH_RATE_KEY_SECRET = originalRateKey;
    }
  });
