import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { resumeStep, stepErrors, onboardingDestination } from './onboarding.js';
const require = createRequire(import.meta.url); const { ownerDto } = require('../../../../backend/src/utils/profile.js');
const draft = () => ownerDto({ _id: 'owner', name: 'Name', email: 'owner@example.test', profile: { headline: 'H', organization: 'O', bio: 'B', preferredRole: 'frontend', experienceLevel: 'beginner', skills: ['JS'] } });
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
let server; let controls; let fields; let dropdown;
before(async () => {
  server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), server: { middlewareMode: true }, appType: 'custom' });
  controls = (await server.ssrLoadModule('/src/features/profile/PrivacyControls.jsx')).default;
  fields = (await server.ssrLoadModule('/src/features/profile/ProfileFields.jsx')).default;
  dropdown = (await server.ssrLoadModule('/src/components/AccountDropdown.jsx')).default;
  for (const path of ['/src/pages/Onboarding.jsx', '/src/pages/AccountSecurity.jsx', '/src/App.jsx']) await server.ssrLoadModule(path);
});
after(async () => { await server?.close(); });
const render = (component, props) => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(component, props)));
test('G-T02/G-T03 minimal required fields, optional social/availability, data-derived resume and safe destination', () => {
  const value = draft(); for (const step of [1, 2, 3]) assert.deepEqual(stepErrors(value, step), {}); assert.equal(resumeStep(value), 3);
  value.profile.headline = ''; assert.ok(stepErrors(value, 1).headline); assert.equal(resumeStep(value), 1);
  value.profile.headline = 'H'; value.profile.skills = []; assert.ok(stepErrors(value, 2).skills); assert.equal(resumeStep(value), 2);
  value.profile.bio = ' '; assert.ok(stepErrors(value, 2).bio);
  for (const target of ['https://evil.test', '//evil.test', '/onboarding', '/onboarding?x', '/login', '/profile']) assert.equal(onboardingDestination(target), '/');
  assert.equal(onboardingDestination('/teams/123/board'), '/teams/123/board');
});
test('G-T02 SSR shared Profile fields render correct wizard groups and required semantics, no duplicated owner-only controls', () => {
  const props = { draft: draft(), change() {}, errors: {}, setErrors() {}, skill: '', setSkill() {}, skillError: '', setSkillError() {}, showAccountFields: false, requiredKeys: ['headline', 'organization', 'bio', 'preferredRole', 'experienceLevel'] };
  const personal = render(fields, { ...props, group: 'personal' }); assert.ok(personal.includes('profile-headline')); assert.ok(!personal.includes('security-')); assert.ok(!personal.includes('Vai trò tài khoản')); assert.ok(personal.includes('required=""')); assert.ok(!personal.includes('Liên kết &amp; Portfolio'));
  const professional = render(fields, { ...props, group: 'professional' }); assert.ok(professional.includes('profile-bio')); assert.ok(professional.includes('Kỹ năng')); assert.ok(!professional.includes('profile-headline'));
  const connections = render(fields, { ...props, group: 'connections' }); assert.ok(connections.includes('social-github')); assert.ok(!connections.includes('required=""')); assert.ok(!connections.includes('Khả năng cộng tác'));
});
test('G-T07 SSR selectable radio cards, selected text, visibility-only controls preserve legacy values', () => {
  const value = { visibility: 'private', showEmail: true, showSocialLinks: false, showActivity: false };
  const html = render(controls, { value, onChange() {} });
  assert.equal((html.match(/type="radio"/g) || []).length, 3); assert.equal((html.match(/role="switch"/g) || []).length, 0);
  assert.ok(html.includes('✓ Đã chọn')); assert.ok(!html.includes('Thông tin được chia sẻ')); assert.ok(!html.includes('aria-checked="true"'));
  assert.deepEqual(value, { visibility: 'private', showEmail: true, showSocialLinks: false, showActivity: false });
});
test('G-T08 SSR dropdown has avatar-only trigger, hidden identity/role header, expected account links, no email', () => {
  const html = render(dropdown, { user: { _id: 'owner', name: 'Tên dài '.repeat(20), role: 'admin', email: 'private@example.test', profile: { avatarColor: 'rose' } }, logout() {} });
  assert.ok(html.includes('aria-label="Menu tài khoản"')); assert.ok(html.includes('aria-expanded="false"')); assert.ok(html.includes('hidden=""')); assert.ok(html.includes('Quản trị viên'));
  assert.ok(html.includes('href="/profile"')); assert.ok(html.includes('href="/account/security"')); assert.ok(!html.includes('private@example.test')); assert.ok(html.includes('max-w-[calc(100vw-2rem)]'));
});
test('G-T03/G-T04/G-T05 source lifecycle: sequential step3 revision, persisted completion only, auth initialization/monotonic sync', () => {
  const wizard = read('../../pages/Onboarding.jsx'); const context = read('../../context/AuthContext.jsx'); const guard = read('../../components/OnboardingGuard.jsx'); const auth = read('../auth/AuthForm.jsx');
  assert.ok(wizard.includes('await updateProfile(body, controller.signal)')); assert.ok(wizard.includes('await updatePrivacy({ revision: value.revision')); assert.ok(wizard.includes('await completeOnboarding(draft.revision'));
  assert.ok(wizard.includes('resumeStep(profile)')); assert.ok(wizard.includes('setConflict(e.response?.status === 409)')); assert.ok(!wizard.includes('sessionStorage.setItem'));
  assert.ok(guard.indexOf('if (loading)') < guard.indexOf('user?.onboardingCompleted')); assert.ok(guard.includes("to=\"/onboarding\""));
  assert.ok(context.includes('onboardingCompleted: value.onboardingCompleted')); assert.ok(context.includes('current.onboardingCompleted === true'));
  assert.ok(auth.includes("identity.onboardingCompleted === false ? '/onboarding'")); assert.ok(auth.includes('error.accountCreated') || auth.includes('e.accountCreated'));
  const registrations = read('../registrations/RegistrationsContext.jsx');
  // Behavioral eligibility/session/cancellation/mutation coverage lives in productIntegration.test.js.
  assert.ok(registrations.includes('user && user.onboardingCompleted !== false'));
  assert.ok(registrations.includes('`${user._id}:${sessionId.current}`'));
  assert.ok(registrations.includes('[owner, revision, savedPage]'));
});
test('G-T06/G-T09 no dead completion code, standalone security outside onboarding gate, account section reuse', () => {
  const profile = read('../../pages/Profile.jsx'); const app = read('../../App.jsx'); const security = read('../../pages/AccountSecurity.jsx');
  assert.ok(!profile.includes('ProfileCompletion')); assert.ok(!profile.includes("['security', 'Bảo mật']")); assert.ok(profile.includes('<ProfileStatistics'));
  for (const path of ['./ProfileCompletion.jsx', './profileCompletion.js', './profileCompletion.test.js']) assert.equal(existsSync(new URL(path, import.meta.url)), false);
  assert.ok(app.indexOf('path="account/security"') < app.indexOf('<Route element={<ProtectedRoute />}><Route element={<OnboardingGuard />}'));
  assert.ok(security.includes('<AccountSecuritySections')); assert.ok(security.includes('user.onboardingCompleted === false && <Link')); assert.ok(security.includes('to="/onboarding"')); assert.ok(!security.includes('H? s? c?a t?i'));
});
test('G-T07/G-T08 source draft/preview and hover-click-touch-keyboard/outside/route cleanup contracts', () => {
  const form = read('./PrivacyForm.jsx'); const source = read('../../components/AccountDropdown.jsx');
  assert.ok(form.includes('busy || conflict || !dirty')); assert.ok(form.includes('<PrivacyControls')); assert.ok(form.includes('Có thay đổi chưa lưu')); assert.ok(form.includes('Xem trước hồ sơ đã lưu'));
  assert.ok(source.includes("event.pointerType === 'mouse'")); assert.ok(source.includes('if (pinned) close()')); assert.ok(source.includes("event.key === 'Escape'")); assert.ok(source.includes("event.key === 'ArrowDown'"));
  assert.ok(source.includes("addEventListener('pointerdown'")); assert.ok(source.includes("removeEventListener('pointerdown'")); assert.ok(source.includes('location.pathname, location.search, location.hash'));
  assert.ok(!source.includes('getProfile('));
});
