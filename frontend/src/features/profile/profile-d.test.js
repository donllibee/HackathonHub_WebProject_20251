import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { availabilities, validatePatch } from './profileValidation.js';
const require = createRequire(import.meta.url);
const backend = require('../../../../backend/src/utils/profile.js');
test('D07 availability validation matches backend after onboarding supersedes completion', () => {
  assert.deepEqual(availabilities, backend.availabilities);
  for (const availability of availabilities) {
    const body = { revision: 2, profile: { availability } };
    assert.deepEqual(validatePatch(body), backend.validatePatch(body));
    assert.deepEqual(validatePatch(body).set, { 'profile.availability': availability });
  }
  for (const availability of ['online', null, {}, 1, ['available']]) assert.throws(() => validatePatch({ revision: 0, profile: { availability } }));
});
test('D08 protected routes and privacy revision share owner state (source contract, not browser)', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  const app = read('../../App.jsx');
  assert.ok(app.indexOf('<Route path="users/:userId"') > app.indexOf('<Route element={<ProtectedRoute />}'));
  const page = read('../../pages/Profile.jsx'); const form = read('./PrivacyForm.jsx');
  assert.ok(form.includes('revision: profile.revision')); assert.ok(form.includes('onSaved(value)'));
  assert.ok(page.includes('revision: value.revision, privacy: value.privacy'));
  const link = read('../../components/ProfileLink.jsx'); assert.ok(link.includes("import Avatar from './Avatar.jsx'")); assert.ok(link.includes('event.stopPropagation()'));
  const publicPage = read('../../pages/PublicProfile.jsx'); assert.ok(publicPage.includes('result?.key === key')); assert.ok(publicPage.includes('sessionId.current === generation'));
  assert.ok(!publicPage.includes('sessionStorage.setItem')); assert.ok(publicPage.includes('controller.abort()'));
  const team = read('../../pages/TeamDetail.jsx'); assert.ok(team.includes('member.email &&')); assert.ok(team.includes('value={m._id}'));
});
