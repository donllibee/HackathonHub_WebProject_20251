import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

let server; let ui; let Button; let Fields;
before(async () => {
  server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), server: { middlewareMode: true }, appType: 'custom' });
  ui = await server.ssrLoadModule('/src/features/profile/ProfileUI.jsx');
  Button = (await server.ssrLoadModule('/src/components/Button.jsx')).default;
  Fields = (await server.ssrLoadModule('/src/features/profile/ProfileFields.jsx')).default;
  for (const path of ['/src/pages/Profile.jsx', '/src/pages/PublicProfile.jsx', '/src/features/profile/ProfileStatistics.jsx']) await server.ssrLoadModule(path);
});
after(async () => { await server?.close(); });
const render = (component, props) => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(component, props)));
const profile = () => ({ avatarColor: 'emerald', headline: 'Fullstack Developer', preferredRole: 'fullstack', organization: 'Trường học', bio: 'Dòng một\n<script>alert(1)</script>', skills: ['JavaScript', 'Kỹ năng rất dài'.repeat(3)], experienceLevel: 'beginner', socialLinks: { github: 'https://github.com/example' } });

test('POL02 owner/admin/public share identity, chosen avatar, no duplicate role or public owner actions', () => {
  const props = { name: 'Nguyễn '.repeat(20), profile: profile() };
  const publicHtml = render(ui.ProfileHeader, props);
  assert.equal((publicHtml.match(/Fullstack Developer/g) || []).length, 1);
  assert.ok(publicHtml.includes('Trường học')); assert.ok(!publicHtml.includes('Quản trị viên'));
  assert.ok(!publicHtml.includes('<button')); assert.ok(!publicHtml.includes('profile-header-actions'));
  const admin = render(ui.ProfileHeader, { ...props, admin: true, owner: true, actions: React.createElement('button', null, 'Chỉnh sửa hồ sơ') });
  assert.ok(admin.includes('Quản trị viên')); assert.ok(admin.includes('Chỉnh sửa hồ sơ'));
  assert.equal(publicHtml.match(/background-color:[^;]+/)[0], admin.match(/background-color:[^;]+/)[0]);
});
test('POL03/POL05 portfolio escapes bio, preserves lines, safe labeled external links and every skill', () => {
  const value = profile(); const html = render(ui.ProfilePortfolio, { profile: value });
  assert.ok(html.includes('Dòng một\n&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!html.includes('<script>')); assert.ok(html.includes(value.skills[1]));
  assert.ok(html.includes('href="https://github.com/example"')); assert.ok(html.includes('target="_blank"')); assert.ok(html.includes('rel="noopener noreferrer"')); assert.ok(html.includes('GitHub'));
  assert.ok(!html.includes('Lưu thay đổi')); assert.ok(!html.includes('Chỉnh sửa hồ sơ'));
});
test('POL05/POL12 omitted public fields produce no placeholder, invented zero, email or social section', () => {
  const limited = { skills: [], bio: '', experienceLevel: '' };
  assert.equal(render(ui.ProfilePortfolio, { profile: limited }), '');
  const visible = render(ui.ProfilePortfolio, { profile: { ...limited, bio: 'Nội dung được phép' } });
  for (const hidden of ['Email', 'Liên kết', 'Kỹ năng', 'Chưa có', '>0<']) assert.ok(!visible.includes(hidden));
  const owner = render(ui.ProfilePortfolio, { profile: limited, owner: true });
  assert.ok(owner.includes('Chưa có lời giới thiệu')); assert.ok(owner.includes('Chưa có kỹ năng')); assert.ok(owner.includes('Chưa có liên kết'));
});
test('POL09 busy remains disabled even with disabled=false and ghost remains an action button', () => {
  const busy = render(Button, { busy: true, disabled: false, children: 'Lưu thay đổi' });
  assert.ok(busy.includes('disabled=""')); assert.ok(busy.includes('aria-busy="true"')); assert.ok(busy.includes('Đang xử lý'));
  const ghost = render(Button, { variant: 'ghost', children: 'Làm mới' });
  assert.ok(ghost.includes('type="button"')); assert.ok(!ghost.includes('<a')); assert.ok(!ghost.includes('underline'));
});

test('MR1.1 destructive triggers keep shared focus/density/disabled states and reserve solid red for confirmation', () => {
  for (const variant of ['dangerOutline', 'dangerGhost']) {
    const html = render(Button, { variant, density: 'compact', disabled: true, children: 'Action' });
    assert.ok(html.includes('text-red-700')); assert.ok(html.includes('hover:bg-red-50'));
    assert.ok(!html.includes('bg-red-700')); assert.ok(!html.includes('text-slate-700'));
    assert.ok(html.includes('--hh-control-compact')); assert.ok(html.includes('focus-visible:outline-2'));
    assert.ok(html.includes('disabled=""'));
  }
  assert.ok(render(Button, { variant: 'danger', children: 'Confirm' }).includes('bg-red-700'));
});
test('POL06 shared form keeps bio editable, eight named color options, linked validation errors and skill controls', () => {
  const html = render(Fields, { draft: { name: 'Name', email: 'owner@example.test', profile: { ...profile(), major: '', location: '', availability: 'open_to_team' } }, change() {}, errors: { preferredRole: 'Lỗi vai trò' }, setErrors() {}, skill: '', setSkill() {}, skillError: '', setSkillError() {} });
  assert.equal((html.match(/type="radio"/g) || []).length, 8);
  assert.ok(html.includes('id="profile-bio"')); assert.ok(html.includes('<textarea'));
  assert.ok(html.includes('aria-describedby="profile-preferredRole-error"')); assert.ok(html.includes('id="profile-preferredRole-error"'));
  assert.ok(html.includes('aria-label="Xóa kỹ năng JavaScript"')); assert.ok(html.includes('Giới thiệu bản thân'));
});
