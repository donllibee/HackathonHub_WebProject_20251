import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { validatePasswordChange, validateEmailChange } from './securityValidation.js';
import { verificationToken, shouldClearVerifiedSession } from './emailVerification.js';
let server; let passwordField; let requirements; let account;
before(async () => {
  server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), server: { middlewareMode: true }, appType: 'custom' });
  passwordField = (await server.ssrLoadModule('/src/features/auth/PasswordField.jsx')).default;
  requirements = (await server.ssrLoadModule('/src/features/auth/PasswordRequirements.jsx')).default;
  account = await server.ssrLoadModule('/src/features/profile/AccountSecurity.jsx');
  await server.ssrLoadModule('/src/pages/VerifyEmailChange.jsx');
});
after(async () => { await server?.close(); });
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
test('F01/F07 current legacy password and new policy reuse existing helper without trimming', () => {
  const valid = { currentPassword: 'mật khẩu cũ', newPassword: 'Different-pass9!', confirmPassword: 'Different-pass9!' };
  assert.deepEqual(validatePasswordChange(valid), {});
  assert.ok(validatePasswordChange({ ...valid, newPassword: 'Có dấu123!', confirmPassword: 'Có dấu123!' }).newPassword);
  assert.ok(validatePasswordChange({ ...valid, newPassword: ' Different-pass9!', confirmPassword: ' Different-pass9!' }).newPassword);
  assert.ok(validatePasswordChange({ ...valid, confirmPassword: 'different' }).confirmPassword);
  assert.ok(validatePasswordChange({ ...valid, currentPassword: 'short' }).currentPassword);
  assert.ok(validatePasswordChange({ ...valid, currentPassword: 'é'.repeat(37) }).currentPassword);
});
test('F02/F07 email normalization/same email/legacy current/password input validations', () => {
  assert.deepEqual(validateEmailChange({ newEmail: ' New@Example.Test ', currentPassword: 'mật khẩu cũ' }, 'old@example.test'), {});
  assert.ok(validateEmailChange({ newEmail: ' OLD@Example.Test ', currentPassword: 'mật khẩu cũ' }, 'old@example.test').newEmail);
  assert.ok(validateEmailChange({ newEmail: 'bad', currentPassword: '' }, 'old@example.test').newEmail);
});
test('F03/F07 fragment token is strict; session cleanup requires verified account and unchanged session', () => {
  const token = 'a'.repeat(64); assert.equal(verificationToken('#token=' + token), token);
  for (const hash of ['', '#token=bad', '#token=' + token + '&token=' + token, '#token=' + token + '&account=other']) assert.equal(verificationToken(hash), '');
  assert.equal(shouldClearVerifiedSession('owner', 'owner', 1, 1, 'token', 'token'), true);
  for (const args of [['owner', 'another', 1, 1, 'token', 'token'], ['owner', 'owner', 1, 2, 'token', 'token'], ['owner', 'owner', 1, 1, 'old', 'new'], ['owner', null, 1, 1, null, null]]) assert.equal(shouldClearVerifiedSession(...args), false);
});
test('F07 shared password controls compile/render accessible independent toggles and rules', () => {
  const html = renderToStaticMarkup(React.createElement('div', null,
    React.createElement(passwordField, { id: 'current', label: 'Mật khẩu hiện tại', value: '', onChange() {}, autoComplete: 'current-password' }),
    React.createElement(passwordField, { id: 'new', label: 'Mật khẩu mới', value: '', onChange() {}, autoComplete: 'new-password' }),
    React.createElement(requirements, { id: 'rules', password: 'Different-pass9!' })));
  assert.equal((html.match(/aria-pressed="false"/g) || []).length, 2); assert.ok(html.includes('current-password')); assert.ok(html.includes('new-password'));
  assert.equal((html.match(/Đã đáp ứng:/g) || []).length, 6);
  for (const name of ['ChangePasswordForm', 'ChangeEmailForm', 'LogoutAllSection', 'default']) assert.equal(typeof account[name], 'function');
});
test('F07 shared security tab, confirmation POST, session guard and no password/token persistence (source contract)', () => {
  const profile = read('../../pages/Profile.jsx'); const source = read('./AccountSecurity.jsx'); const verify = read('../../pages/VerifyEmailChange.jsx'); const app = read('../../App.jsx');
  assert.ok(!profile.includes("['security', 'Bảo mật']")); assert.ok(read('../../pages/AccountSecurity.jsx').includes('<AccountSecuritySections'));
  assert.ok(app.includes('path="account/security"'));
  assert.ok(profile.includes("!isAdmin && <div hidden={tab !== 'privacy'}"));
  assert.equal((source.match(/<PasswordRequirements /g) || []).length, 1); assert.ok(source.includes('<ConfirmAction ')); assert.ok(!source.includes('window.confirm(')); assert.ok(source.includes('pending.current'));
  assert.ok(source.includes('sessionId.current === generation')); assert.ok(source.includes('request.current?.abort()')); assert.ok(source.includes('currentPassword: values.currentPassword, newPassword: values.newPassword'));
  assert.ok(!source.includes('sessionStorage.setItem')); assert.ok(!verify.includes('sessionStorage.setItem')); assert.ok(verify.includes("meta.content = 'no-referrer'"));
  assert.ok(verify.includes("navigate('/verify-email-change', { replace: true })")); assert.ok(verify.includes('onClick={confirm}')); assert.ok(verify.includes('shouldClearVerifiedSession('));
  assert.ok(app.indexOf('path="verify-email-change"') < app.indexOf('<Route element={<ProtectedRoute role="admin" />}'));
});
