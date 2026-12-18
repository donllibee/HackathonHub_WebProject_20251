const { test, before, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');
const User = require('../src/models/User');
const controller = require('../src/controllers/accountSecurity.controller');
const rate = require('../src/middleware/recoveryRate');
const mail = require('../src/services/email');
const { digest } = require('../src/utils/accountSecurity');
const ownerDto = require('../src/utils/profile').ownerDto;
const owner = '507f1f77bcf86cd799439011';
const legacy = 'mật khẩu cũ'; const nextPassword = 'Different-pass9!';
const config = { origin: 'http://localhost:5173', ttl: 15, keySecret: randomBytes(32).toString('hex'), timeout: 1000 };
let hash; let records; let sent; let quotas; let originals; let writes;
before(async () => { hash = await bcrypt.hash(legacy, 12); });
const clone = value => value == null ? value : structuredClone(value);
const get = (object, key) => key.split('.').reduce((value, part) => value?.[part], object);
function matches(record, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$and') return value.every(item => matches(record, item));
    if (key === '$or') return value.some(item => matches(record, item));
    const actual = get(record, key);
    if (value && typeof value === 'object' && !(value instanceof Date)) return Object.entries(value).every(([op, operand]) => op === '$exists' ? (actual !== undefined) === operand : op === '$gt' ? actual > operand : op === '$lte' ? actual <= operand : false);
    return actual instanceof Date && value instanceof Date ? +actual === +value : actual === value;
  });
}
function apply(record, update) {
  for (const [key, value] of Object.entries(update.$set || {})) record[key] = clone(value);
  for (const key of Object.keys(update.$unset || {})) delete record[key];
  for (const [key, value] of Object.entries(update.$inc || {})) record[key] = (record[key] || 0) + value;
}
function query(value) { return { select() { return Promise.resolve(clone(value)); }, then(resolve, reject) { return Promise.resolve(clone(value)).then(resolve, reject); } }; }
function response() { return { statusCode: 200, headers: {}, status(code) { this.statusCode = code; return this; }, set(key, value) { this.headers[key] = value; return this; }, json(value) { this.value = value; return this; } }; }
const req = body => ({ body, user: clone(records[0]), app: { locals: { emailChangeConfig: config, authSecurityConfig: config } } });
const pending = token => ({ tokenHash: digest(token), originalEmail: records[0].email, newEmail: 'new@example.test', authVersionAtRequest: records[0].authVersion || 0, requestedAt: new Date(), expiresAt: new Date(Date.now() + 900000) });
beforeEach(() => {
  records = [{ _id: owner, name: 'Owner', email: 'old@example.test', passwordHash: hash, role: 'admin', authVersion: 2, loginStateVersion: 3, loginFailedAttempts: 5, loginLockedUntil: new Date(Date.now() + 300000), loginLockEventId: 'event', loginRecoveryAcceptedEventId: 'event', loginAlertAttemptedAt: new Date(), passwordResetTokenHash: 'reset-hash', passwordResetExpiresAt: new Date(Date.now() + 900000), profile: { headline: 'Preserved' }, privacy: { visibility: 'private' }, profileRevision: 4 }];
  sent = []; quotas = []; writes = [];
  originals = [User.findById, User.findOne, User.exists, User.findOneAndUpdate, User.updateOne, rate.consume, mail.sendEmail];
  User.findById = id => query(records.find(record => record._id === String(id)) || null);
  User.findOne = filter => query(records.find(record => matches(record, filter)) || null);
  User.exists = async filter => Boolean(records.find(record => matches(record, filter)));
  User.findOneAndUpdate = async (filter, update) => { writes.push({ filter, update }); const record = records.find(record => matches(record, filter)); if (!record) return null; const previous = clone(record); apply(record, update); return previous; };
  User.updateOne = async (filter, update) => { writes.push({ filter, update }); const record = records.find(record => matches(record, filter)); if (record) apply(record, update); return { modifiedCount: record ? 1 : 0 }; };
  rate.consume = async (c, scope, identity, seconds, limit) => { quotas.push({ scope, identity, seconds, limit }); return { allowed: true, retryAfter: 60 }; };
  mail.sendEmail = async (c, message) => { sent.push(message); };
});
afterEach(() => { [User.findById, User.findOne, User.exists, User.findOneAndUpdate, User.updateOne, rate.consume, mail.sendEmail] = originals; });

test('F01 legacy current password, bcrypt cost12 update, versions/revocation/lock cleanup preserve profile and alert cooldown (mock CAS)', async () => {
  records[0].emailChangePending = pending('a'.repeat(64)); const previous = clone(records[0]); const res = response();
  await controller.changePassword(req({ currentPassword: legacy, newPassword: nextPassword }), res);
  assert.deepEqual(res.value, { data: null }); assert.ok(await bcrypt.compare(nextPassword, records[0].passwordHash)); assert.equal(bcrypt.getRounds(records[0].passwordHash), 12);
  assert.equal(records[0].authVersion, 3); assert.equal(records[0].loginStateVersion, 4); assert.equal(records[0].loginFailedAttempts, 0);
  for (const key of ['emailChangePending', 'passwordResetTokenHash', 'passwordResetExpiresAt', 'passwordResetRequestedAt', 'loginLockedUntil', 'loginLockEventId', 'loginRecoveryAcceptedEventId']) assert.equal(records[0][key], undefined);
  for (const key of ['_id', 'email', 'role', 'profile', 'privacy', 'profileRevision', 'loginAlertAttemptedAt']) assert.deepEqual(records[0][key], previous[key]);
  assert.equal(writes[0].filter.passwordHash, previous.passwordHash); assert.equal(writes[0].filter.$and.length, 2);
});
test('F01 allowlist/policy/wrong-current/reuse rejection and stale login revision fail closed', async () => {
  for (const body of [{ currentPassword: legacy, newPassword: 'short' }, { currentPassword: legacy, newPassword: nextPassword, userId: owner }, { currentPassword: legacy, newPassword: 'Có dấu123!' }, { currentPassword: legacy, newPassword: 'Password123' }]) await assert.rejects(controller.changePassword(req(body), response()), { status: 400 });
  await assert.rejects(controller.changePassword(req({ currentPassword: 'incorrect!', newPassword: nextPassword }), response()), { status: 400 }); assert.equal(writes.length, 0);
  records[0].passwordHash = await bcrypt.hash(nextPassword, 12);
  await assert.rejects(controller.changePassword(req({ currentPassword: nextPassword, newPassword: nextPassword }), response()), { status: 400 });
  const update = User.findOneAndUpdate; User.findOneAndUpdate = (filter, change) => { records[0].loginStateVersion++; return update(filter, change); };
  const res = response(); await controller.changePassword(req({ currentPassword: nextPassword, newPassword: 'Another-pass8!' }), res); assert.equal(res.statusCode, 409);
});
test('F01 legacy missing versions accept zero CAS without migration', async () => {
  delete records[0].authVersion; delete records[0].loginStateVersion;
  await controller.changePassword(req({ currentPassword: legacy, newPassword: nextPassword }), response());
  assert.equal(records[0].authVersion, 1); assert.equal(records[0].loginStateVersion, 1);
});
test('F02 normalized request stores only hash with15minute TTL, sends new address/fragment, keeps canonical email/lock/reset', async () => {
  const previous = clone(records[0]); const res = response();
  await controller.requestEmail(req({ newEmail: ' New@Example.Test ', currentPassword: legacy }), res);
  const p = records[0].emailChangePending; const token = /#token=([a-f0-9]{64})/.exec(sent[0].text)?.[1];
  assert.ok(token); assert.equal(p.tokenHash === token, false); assert.equal(digest(token) === p.tokenHash, true); assert.equal(p.newEmail, 'new@example.test'); assert.equal(p.authVersionAtRequest, 2);
  assert.equal(+p.expiresAt - +p.requestedAt, 900000); assert.equal(records[0].email, previous.email); assert.equal(records[0].authVersion, 2); assert.equal(records[0].loginStateVersion, 4);
  assert.equal(sent[0].to, 'new@example.test'); assert.ok(sent[0].text.includes('/verify-email-change#token=')); assert.deepEqual(res.value, { data: null });
  for (const key of ['passwordHash', 'passwordResetTokenHash', 'loginFailedAttempts', 'loginLockedUntil', 'profile', 'privacy']) assert.deepEqual(records[0][key], previous[key]);
  assert.deepEqual(quotas.map(({ scope, seconds, limit }) => [scope, seconds, limit]), [['change-email-user', 3600, 3], ['change-email-target', 3600, 3]]);
  assert.equal(ownerDto(records[0]).emailChangePending, undefined);
});
test('F02 same/duplicate/wrong-current/shape/cooldown/quota reject without claiming pending', async () => {
  await assert.rejects(controller.requestEmail(req({ newEmail: 'OLD@example.test', currentPassword: legacy }), response()), { status: 400 });
  await assert.rejects(controller.requestEmail(req({ newEmail: 'new@example.test', currentPassword: 'incorrect!' }), response()), { status: 400 });
  await assert.rejects(controller.requestEmail(req({ newEmail: 'new@example.test', currentPassword: legacy, role: 'admin' }), response()), { status: 400 });
  records.push({ _id: 'other', email: 'taken@example.test' }); let res = response(); await controller.requestEmail(req({ newEmail: 'taken@example.test', currentPassword: legacy }), res); assert.equal(res.statusCode, 409);
  records[0].emailChangeRequestedAt = new Date(); res = response(); await controller.requestEmail(req({ newEmail: 'new@example.test', currentPassword: legacy }), res); assert.equal(res.statusCode, 429); assert.ok(+res.headers['Retry-After'] > 0);
  delete records[0].emailChangeRequestedAt; rate.consume = async () => ({ allowed: false, retryAfter: 45 }); res = response(); await controller.requestEmail(req({ newEmail: 'new@example.test', currentPassword: legacy }), res); assert.equal(res.statusCode, 429);
  assert.equal(writes.length, 0); assert.equal(sent.length, 0);
});
test('F02/F06 delivery failure restores previous pending only while exact hash/version owns claim, never resurrects canceled pending', async () => {
  const previous = pending('b'.repeat(64)); records[0].emailChangePending = previous;
  mail.sendEmail = async () => { throw new Error('mock provider down'); };
  let res = response(); await controller.requestEmail(req({ newEmail: 'new@example.test', currentPassword: legacy }), res);
  assert.equal(res.statusCode, 503); assert.deepEqual(records[0].emailChangePending, previous); assert.ok(records[0].emailChangeRequestedAt); assert.equal(records[0].email, 'old@example.test');
  delete records[0].emailChangeRequestedAt;
  mail.sendEmail = async () => { records[0].authVersion++; delete records[0].emailChangePending; throw new Error('mock provider down'); };
  res = response(); await controller.requestEmail(req({ newEmail: 'new@example.test', currentPassword: legacy }), res);
  assert.equal(res.statusCode, 503); assert.equal(records[0].emailChangePending, undefined);
});
test('F03/F04 verify single-use atomically increments versions, preserves lock/relationships, old-address notification failure remains success', async () => {
  const token = 'c'.repeat(64); records[0].emailChangePending = pending(token); const previous = clone(records[0]);
  mail.sendEmail = async (c, message) => { sent.push(message); throw new Error('mock notification failure'); };
  const res = response(); await controller.verifyEmail(req({ token }), res);
  assert.deepEqual(res.value, { data: null }); assert.equal(res.headers['X-Email-Change-User-Id'], owner); assert.equal(records[0].email, 'new@example.test');
  assert.equal(records[0].authVersion, 3); assert.equal(records[0].loginStateVersion, 4); assert.equal(records[0].emailChangePending, undefined); assert.equal(records[0].passwordResetTokenHash, undefined);
  for (const key of ['_id', 'passwordHash', 'role', 'loginFailedAttempts', 'loginLockedUntil', 'loginLockEventId', 'profile', 'privacy', 'profileRevision']) assert.deepEqual(records[0][key], previous[key]);
  assert.equal(sent[0].to, 'old@example.test'); assert.equal(sent[0].text.includes(token), false); assert.equal(sent[0].text.includes('http'), false);
  const again = response(); await controller.verifyEmail(req({ token }), again); assert.equal(again.statusCode, 400); assert.equal(sent.length, 1);
});
test('F03 malformed/expired/superseded/security-binding/duplicate/stale commit rejection', async () => {
  const token = 'd'.repeat(64); let res = response(); await controller.verifyEmail(req({ token: 'invalid' }), res); assert.equal(res.statusCode, 400);
  for (const kind of ['expired', 'superseded', 'version', 'original']) {
    records[0].emailChangePending = pending(token);
    if (kind === 'expired') records[0].emailChangePending.expiresAt = new Date(Date.now() - 1);
    if (kind === 'superseded') records[0].emailChangePending.tokenHash = digest('e'.repeat(64));
    if (kind === 'version') records[0].emailChangePending.authVersionAtRequest = 1;
    if (kind === 'original') records[0].emailChangePending.originalEmail = 'another@example.test';
    res = response(); await controller.verifyEmail(req({ token }), res); assert.equal(res.statusCode, 400);
  }
  records[0].emailChangePending = pending(token); User.findOneAndUpdate = async () => { throw Object.assign(new Error('duplicate'), { code: 11000 }); };
  res = response(); await controller.verifyEmail(req({ token }), res); assert.equal(res.statusCode, 409); assert.ok(records[0].emailChangePending); assert.equal(records[0].email, 'old@example.test');
  User.findOneAndUpdate = async () => null; res = response(); await controller.verifyEmail(req({ token }), res); assert.equal(res.statusCode, 400);
});
test('F05 logout-all preserves reset token, lock, password, email, profile; cancels pending and rejects stale authVersion', async () => {
  records[0].emailChangePending = pending('f'.repeat(64)); const previous = clone(records[0]); const request = req({}); const res = response(); await controller.logoutAll(request, res);
  assert.deepEqual(res.value, { data: null }); assert.equal(records[0].authVersion, 3); assert.equal(records[0].loginStateVersion, 4); assert.equal(records[0].emailChangePending, undefined);
  for (const key of ['passwordHash', 'email', 'passwordResetTokenHash', 'passwordResetExpiresAt', 'loginLockedUntil', 'loginLockEventId', 'loginFailedAttempts', 'profile', 'privacy', 'role', 'profileRevision']) assert.deepEqual(records[0][key], previous[key]);
  const again = response(); await controller.logoutAll(request, again); assert.equal(again.statusCode, 409);
});
test('F06 reset cancels pending email; stale login cannot issue an active session after security version change (mock)', async () => {
  records[0].passwordResetTokenHash = digest('a'.repeat(64)); records[0].emailChangePending = pending('b'.repeat(64));
  await require('../src/controllers/recovery.controller').reset({ body: { token: 'a'.repeat(64), password: nextPassword } }, response());
  assert.equal(records[0].emailChangePending, undefined); assert.equal(records[0].authVersion, 3); assert.equal(records[0].loginFailedAttempts, 0);
  const update = User.findOneAndUpdate; User.findOneAndUpdate = (filter, change) => { records[0].authVersion++; return update(filter, change); };
  const result = await require('../src/services/loginSecurity').passwordLogin({ email: records[0].email, password: nextPassword }, { failures: 5, lockMinutes: 5, alertMinutes: 30 }, null);
  assert.equal(result, null);
  const source = require('node:fs').readFileSync(require.resolve('../src/services/passwordRecovery'), 'utf8');
  assert.ok(source.includes('_id: user._id, email, $and: conditions')); assert.ok(source.includes('_id: user._id, email, passwordResetTokenHash: hash'));
});
test('F08 independent email configuration/shared adapter/token projection and User legacy compatibility', () => {
  const read = require('../src/config/emailChange');
  assert.equal(read({ EMAIL_CHANGE_ENABLED: 'false' }), null); assert.equal(read({ EMAIL_CHANGE_ENABLED: 'true' }), null);
  const env = { EMAIL_CHANGE_ENABLED: 'true', PASSWORD_RECOVERY_ENABLED: 'false', EMAIL_CHANGE_ORIGIN: 'http://localhost:5173', AUTH_RATE_KEY_SECRET: config.keySecret, BREVO_API_KEY: 'mock-key', EMAIL_FROM_NAME: 'HackathonHub', EMAIL_FROM_ADDRESS: 'sender@example.test' };
  assert.equal(read(env).ttl, 15); assert.equal(read({ ...env, EMAIL_CHANGE_ORIGIN: 'https://example.test/path' }), null); assert.equal(read({ ...env, EMAIL_CHANGE_TTL_MINUTES: 16 }), null);
  const doc = new User({ ...records[0], emailChangePending: pending('a'.repeat(64)), emailChangeRequestedAt: new Date() }).toJSON();
  assert.equal(doc.emailChangePending, undefined); assert.equal(doc.emailChangeRequestedAt, undefined);
  assert.ok(User.schema.indexes().some(([keys, options]) => keys['emailChangePending.tokenHash'] === 1 && options.sparse && options.unique && !options.expireAfterSeconds));
});
test('F02/F03 accepted new pending supersedes old link; verification stays bound to latest address', async () => {
  const oldToken = 'a'.repeat(64); records[0].emailChangePending = pending(oldToken);
  await controller.requestEmail(req({ newEmail: 'latest@example.test', currentPassword: legacy }), response());
  const newToken = /#token=([a-f0-9]{64})/.exec(sent[0].text)?.[1];
  const old = response(); await controller.verifyEmail(req({ token: oldToken }), old); assert.equal(old.statusCode, 400);
  const latest = response(); await controller.verifyEmail(req({ token: newToken }), latest); assert.equal(latest.statusCode, 200); assert.equal(records[0].email, 'latest@example.test');
});
test('F08 all operation guards reuse limiter with approved attempt limits and socket-only source', async () => {
  const { guard } = require('../src/middleware/accountSecurityRate');
  for (const operation of ['password', 'email', 'verify', 'logout']) {
    let passed = false; await guard(operation)({ ...req({}), socket: { remoteAddress: 'socket-peer' }, ip: 'untrusted-forwarded' }, response(), () => { passed = true; }); assert.equal(passed, true);
  }
  assert.deepEqual(quotas.map(({ scope, seconds, limit }) => [scope, seconds, limit]), [
    ['change-password-user', 900, 5], ['change-password-source', 900, 10], ['change-email-source', 900, 5], ['verify-email-source', 900, 10], ['logout-all-user', 900, 10],
  ]);
  assert.equal(quotas[1].identity, 'socket-peer'); assert.equal(quotas[2].identity, 'socket-peer'); assert.equal(quotas[3].identity, 'socket-peer');
});
test('F08 login success/lock/expiry remain intact; forgot lookup no longer matches old email after verification (mock storage)', async () => {
  const login = require('../src/services/loginSecurity').passwordLogin;
  const security = { failures: 5, lockMinutes: 5, alertMinutes: 30 };
  assert.equal((await login({ email: records[0].email, password: legacy }, security, null)).locked, true);
  records[0].loginLockedUntil = new Date(Date.now() - 1);
  const result = await login({ email: records[0].email, password: legacy }, security, null);
  assert.equal(result._id, owner); assert.equal(records[0].loginFailedAttempts, 0); assert.equal(records[0].loginLockedUntil, undefined);
  records[0].loginFailedAttempts = 4;
  assert.equal((await login({ email: records[0].email, password: 'incorrect!' }, security, null)).locked, true);
  assert.equal(records[0].loginFailedAttempts, 5);
  const token = 'f'.repeat(64); records[0].emailChangePending = pending(token); await controller.verifyEmail(req({ token }), response());
  const accepted = await require('../src/services/passwordRecovery').requestRecovery('old@example.test', { ...config, emailMax: 3, cooldown: 60 });
  assert.equal(accepted, false); // Stops before any real email adapter because old lookup has no User.
});
test('F01/F02/F03/F05 actual HTTP auth/rate/400 compatibility and old-JWT invalidation with mock User storage', async () => {
  const previous = process.env.JWT_SECRET; process.env.JWT_SECRET = randomBytes(48).toString('hex'); let server;
  try {
    const app = require('../src/app')({ clientOrigin: config.origin, recoveryConfig: null, authSecurityConfig: config, emailChangeConfig: config });
    server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve)); const base = `http://127.0.0.1:${server.address().port}/api/auth`;
    const token = jwt.sign({ userId: owner, authVersion: 2 }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1m' });
    async function post(path, body, auth = true) {
      const result = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
      return { status: result.status, value: await result.json(), cache: result.headers.get('cache-control') };
    }
    for (const path of ['/change-password', '/change-email', '/logout-all']) { const res = await post(path, {}, false); assert.equal(res.status, 401); assert.equal(res.cache, 'no-store'); }
    assert.equal(quotas.length, 0);
    let result = await post('/change-password', { currentPassword: 'incorrect!', newPassword: nextPassword }); assert.equal(result.status, 400);
    assert.equal((await fetch(base + '/me', { headers: { Authorization: `Bearer ${token}` } })).status, 200);
    const vtoken = 'a'.repeat(64); records[0].emailChangePending = pending(vtoken);
    assert.equal((await fetch(base + '/verify-email-change')).status, 404); assert.ok(records[0].emailChangePending);
    result = await post('/verify-email-change', { token: vtoken }, false); assert.equal(result.status, 200); assert.deepEqual(result.value, { data: null });
    assert.equal((await fetch(base + '/me', { headers: { Authorization: `Bearer ${token}` } })).status, 401);
    assert.deepEqual(quotas.slice(0, 2).map(({ seconds, limit }) => [seconds, limit]), [[900, 5], [900, 10]]);
    rate.consume = async () => ({ allowed: false, retryAfter: 30 }); assert.equal((await post('/verify-email-change', { token: vtoken }, false)).status, 429);
    rate.consume = async () => { throw new Error('storage down'); }; assert.equal((await post('/verify-email-change', { token: vtoken }, false)).status, 503);
  } finally { if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous; if (server) await new Promise(resolve => server.close(resolve)); }
});
