import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

let server; let components;
before(async () => {
  server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), server: { middlewareMode: true }, appType: 'custom' });
  components = await server.ssrLoadModule('/src/features/profile/AdminProfileOverview.jsx');
});
after(async () => { await server?.close(); });
const render = (component, props) => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(component, props)));
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const fields = ['userCount', 'hackathonCount', 'visibleHackathonCount', 'archivedHackathonCount', 'teamCount', 'registrationRecordCount', 'taskCount'];

test('E08 SSR loading and failure render without invented count cards; error has retry', () => {
  const loading = render(components.AdminStatistics, { state: { loading: true } });
  assert.ok(loading.includes('Đang tải thống kê hệ thống')); assert.ok(!loading.includes('<dd'));
  const failure = render(components.AdminStatistics, { state: { error: 'Không thể tải thống kê' }, onRetry() {} });
  assert.ok(failure.includes('role="alert"')); assert.ok(failure.includes('Thử lại')); assert.ok(!failure.includes('<dd')); assert.ok(!failure.includes('Hệ thống chưa có dữ liệu'));
});
test('E03/E04/E08 SSR renders exactly seven real values, Vietnamese labels and zero-data distinctly', () => {
  const data = Object.fromEntries(fields.map((field, index) => [field, 11 + index]));
  const normal = render(components.AdminStatistics, { state: { data } });
  assert.equal((normal.match(/<dd/g) || []).length, 7);
  for (const value of Object.values(data)) assert.ok(normal.includes(`>${value}</dd>`));
  for (const label of ['Tổng số người dùng', 'Hackathon đang hiển thị', 'Hackathon đã lưu trữ', 'Tổng số đội nhóm', 'Tổng số Hackathon', 'Bản ghi theo dõi Hackathon', 'Tổng số công việc']) assert.ok(normal.includes(label));
  assert.ok(normal.includes('không phải số lượt tham gia thực tế'));
  const empty = render(components.AdminStatistics, { state: { data: Object.fromEntries(fields.map(field => [field, 0])) } });
  assert.ok(empty.includes('Hệ thống chưa có dữ liệu')); assert.equal((empty.match(/>0<\/dd>/g) || []).length, 7);
  assert.ok(!normal.includes('Hệ thống chưa có dữ liệu'));
});
test('E06 SSR quick action uses only existing guarded Hackathon route', () => {
  const html = render(components.AdminQuickActions);
  assert.ok(html.includes('href="/admin/hackathons"')); assert.ok(html.includes('Truy cập quản lý'));
  assert.equal((html.match(/<a /g) || []).length, 1);
  const app = read('../../App.jsx');
  assert.ok(app.indexOf('<Route path="admin/hackathons"') > app.indexOf('<Route element={<ProtectedRoute role="admin" />}'));
  assert.ok(!app.includes('admin/profile'));
});
test('E05/E07 role composition preserves shared owner editor and privacy revision (source contract)', () => {
  const page = read('../../pages/Profile.jsx');
  assert.ok(page.includes("user.role === 'user' ? [['activity', 'Hoạt động'], ['privacy', 'Quyền riêng tư']] : []"));
  assert.ok(page.includes("tab === 'overview' ? user.role === 'admin' ? <AdminProfileOverview"));
  assert.ok(page.includes("user.role === 'admin' ? tab !== 'edit' : tab !== 'privacy'"));
  assert.ok(page.includes('revision: value.revision, privacy: value.privacy')); assert.ok(page.includes('revision: draft.revision'));
  assert.ok(page.includes('onSubmit={save}')); assert.ok(page.includes('onClick={edit}')); assert.ok(page.includes('Chỉnh sửa hồ sơ'));
  assert.equal((page.match(/<ProfileHeader /g) || []).length, 1); assert.equal((page.match(/<PrivacyForm /g) || []).length, 1);
  assert.ok(page.includes('<ProfilePortfolio profile={data} email={profile.email} owner />')); assert.ok(page.includes('<ProfileStatistics key='));
  const privacy = read('./PrivacyForm.jsx'); assert.ok(privacy.includes('revision: profile.revision'));
});
test('E05/E08 request is overview-local/admin-only, session-keyed, abortable, and never persisted (source contract)', () => {
  const source = read('./AdminProfileOverview.jsx');
  assert.ok(source.includes("if (user.role !== 'admin') return;"));
  assert.equal((source.match(/getAdminStatistics\(controller.signal\)/g) || []).length, 1);
  assert.ok(source.includes('result?.key === key')); assert.ok(source.includes('sessionId.current === generation'));
  assert.ok(source.includes("sessionStorage.getItem('authToken') === token")); assert.ok(source.includes('controller.abort()'));
  assert.ok(!source.includes('sessionStorage.setItem')); assert.ok(!source.includes('localStorage'));
  assert.ok(source.includes('setAttempt(value => value + 1)'));
  assert.ok(read('../../api/admin.js').includes("client.get('/admin/statistics', { signal })"));
});
