const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../src/utils/profile');
const User = require('../src/models/User');
const controller = require('../src/controllers/profile.controller');
const auth = require('../src/controllers/auth.controller');
const { publicUser } = require('../src/utils/auth');
const fixture = { _id: '507f1f77bcf86cd799439011', name: 'Nguyễn Văn An', email: 'test@example.com', role: 'user' };
test('own DTO allowlist, raw legacy defaults and invalid stored values', () => {
  const dto = rules.ownerDto({ ...fixture, passwordHash: 'hidden', authVersion: 4, loginLockedUntil: new Date(), profile: { avatarColor: 'red', socialLinks: { github: 'javascript:alert(1)' }, assetId: 'hidden' } });
  assert.deepEqual(Object.keys(dto), ['onboardingCompleted', '_id', 'name', 'email', 'role', 'profile', 'privacy', 'createdAt', 'updatedAt', 'revision']);
  assert.equal(dto.revision, 0); assert.equal(dto.profile.avatarColor, 'indigo');
  assert.equal(dto.profile.socialLinks.github, ''); assert.equal(dto.profile.assetId, undefined);
  assert.deepEqual(dto.privacy, { visibility: 'team_members', showEmail: false, showSocialLinks: false, showActivity: false });
});
test('schema defaults and nested validation without DB', async () => {
  const user = new User({ ...fixture, passwordHash: 'hash' });
  await user.validate(); assert.equal(user.profile.avatarColor, 'indigo'); assert.equal(user.privacy.visibility, 'team_members');
  assert.equal(user.profileRevision, 0); assert.equal(user.profile._id, undefined);
  user.profile.avatarColor = 'custom'; await assert.rejects(user.validate());
});
test('PATCH whitelist rejects dangerous/unknown/nested/type/null/empty requests', () => {
  for (const body of [null, [], {}, { revision: 0 }, { revision: -1, name: 'A' }, { revision: '0', name: 'A' },
    ...['role', 'email', 'privacy', 'passwordHash', 'authVersion', 'profileRevision', 'userId', '$set'].map(key => ({ revision: 0, [key]: 'bad' })),
    { revision: 0, profile: null }, { revision: 0, profile: { socialLinks: [] } }, { revision: 0, profile: { availability: 'online' } },
    { revision: 0, profile: { 'socialLinks.github': 'x' } }, { revision: 0, profile: { avatarColor: '#4F46E5' } },
    { revision: 0, profile: { preferredRole: 'admin' } }, { revision: 0, profile: { bio: 'a'.repeat(2001) } }]) {
    assert.throws(() => rules.validatePatch(body), { status: 400 });
  }
});
test('PATCH normalization, partial socials and optional clearing', () => {
  const { set } = rules.validatePatch({ revision: 0, name: '  Nguyễn An  ', profile: { bio: 'Dòng 1\nDòng 2', headline: '', preferredRole: 'fullstack', skills: [' React ', 'react', 'Tiếng Việt'], socialLinks: { github: '' } } });
  assert.equal(set.name, 'Nguyễn An'); assert.equal(set['profile.bio'], 'Dòng 1\nDòng 2'); assert.equal(set['profile.skills'].length, 2);
  assert.equal(set['profile.socialLinks.github'], ''); assert.equal(set['profile.socialLinks.linkedin'], undefined);
  assert.deepEqual(rules.validatePatch({ revision: 1, profile: { skills: [] } }).set, { 'profile.skills': [] });
  assert.throws(() => rules.skills(Array(21).fill('x'))); assert.throws(() => rules.skills([' '])); assert.throws(() => rules.skills(['a'.repeat(41)]));
});
test('social URL boundaries do not allow unsafe host/credential/scheme/IP', () => {
  for (const url of ['http://github.com/u', 'https://github.com.evil.test/u', 'https://user:pass@github.com/u', 'javascript:alert(1)']) assert.throws(() => rules.socialUrl('github', url));
  for (const url of ['https://localhost/a', 'https://foo.localhost', 'https://127.0.0.1', 'https://[::1]', 'https://2130706433']) assert.throws(() => rules.socialUrl('portfolio', url));
  assert.equal(rules.socialUrl('linkedin', 'https://www.linkedin.com/in/test'), 'https://www.linkedin.com/in/test');
  assert.equal(rules.socialUrl('portfolio', 'https://example.com'), 'https://example.com');
});
test('controller atomic CAS uses authenticated owner and only dotted allowed fields (mock, not DB proof)', async () => {
  const original = User.findOneAndUpdate;
  let captured;
  User.findOneAndUpdate = (filter, update, options) => { captured = { filter, update, options }; return { select: projection => { assert.equal(projection, rules.projection); return { lean: async () => ({ ...fixture, profileRevision: 1 }) }; } }; };
  try {
    let result;
    const res = { json: value => { result = value; } };
    await controller.update({ user: fixture, query: {}, body: { revision: 0, profile: { avatarColor: 'blue' } } }, res);
    assert.deepEqual(captured.filter, { _id: fixture._id, $or: [{ profileRevision: 0 }, { profileRevision: { $exists: false } }] });
    assert.deepEqual(captured.update, { $set: { 'profile.avatarColor': 'blue' }, $inc: { profileRevision: 1 } });
    assert.equal(result.data.revision, 1); assert.equal(captured.options.runValidators, true);
    assert.deepEqual(rules.revisionFilter(3), { profileRevision: 3 });
  } finally { User.findOneAndUpdate = original; }
});
test('controller stale revision returns409, legacy auth PATCH increments revision without changing DTO', async () => {
  const original = User.findOneAndUpdate; let captured;
  try {
    User.findOneAndUpdate = () => ({ select: () => ({ lean: async () => null }) });
    let status;
    await controller.update({ user: fixture, query: {}, body: { revision: 2, name: 'New' } }, { status: code => { status = code; return { json: value => value }; } });
    assert.equal(status, 409);
    User.findOneAndUpdate = async (filter, update) => { captured = update; return { ...fixture, name: 'New' }; };
    let result;
    await auth.update({ user: fixture, body: { name: 'New' } }, { json: value => { result = value; } });
    assert.deepEqual(captured, { $set: { name: 'New' }, $inc: { profileRevision: 1 } });
    assert.deepEqual(result.data, publicUser({ ...fixture, name: 'New' }));
  } finally { User.findOneAndUpdate = original; }
});
