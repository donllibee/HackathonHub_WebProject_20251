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
  assert.ok(!normal.includes('không phải số lượt tham gia thực tế'));
  const empty = render(components.AdminStatistics, { state: { data: Object.fromEntries(fields.map(field => [field, 0])) } });
  assert.ok(empty.includes('Hệ thống chưa có dữ liệu')); assert.equal((empty.match(/>0<\/dd>/g) || []).length, 7);
  assert.ok(!normal.includes('Hệ thống chưa có dữ liệu'));
});
test('Final dashboard distribution handles zero, one group, rounding and malformed counts', () => {
  const data = { userCount: 4, hackathonCount: 10, teamCount: 2, registrationRecordCount: 3, visibleHackathonCount: 1, archivedHackathonCount: 2 };
  const html = render(components.AdminStatistics, { dashboard: true, state: { data } });
  assert.ok(html.includes('Phân bổ Hackathon')); assert.ok(html.includes('33,3%')); assert.ok(html.includes('66,7%'));
  assert.ok(html.includes('>3</span>')); // Legacy total10 must not become donut total.
  assert.equal(components.AdminQuickActions, undefined);
  for (const [visible, archived] of [[0,0],[0,3],[3,0]]) {
    const result = render(components.AdminStatistics, { dashboard: true, state: { data: { ...data, visibleHackathonCount: visible, archivedHackathonCount: archived } } });
    assert.ok(!result.includes('NaN')); assert.ok(!result.includes('Infinity'));
    assert.ok(result.includes(visible + archived ? '100%' : 'Chưa có Hackathon'));
  }
  for (const bad of [undefined, null, {}, { ...data, userCount: -1 }, { ...data, teamCount: '2' }]) {
    assert.ok(render(components.AdminStatistics, { dashboard: true, state: { data: bad } }).includes('role="alert"'));
  }
});

test('Final Admin profile is single-page, partial update, no statistics or privacy UI (source review)', () => {
  const page = read('../../pages/Profile.jsx');
  assert.ok(!page.includes('<AdminProfileOverview'));
  assert.ok(page.includes('if (isAdmin)')); assert.ok(page.includes('body.profile = { avatarColor: draft.profile.avatarColor }'));
  assert.ok(page.includes('!isAdmin && <nav')); assert.ok(page.includes('!isAdmin && <div hidden='));
  assert.ok(page.includes('revision: draft.revision'));
  assert.ok(page.includes('onSubmit={save}'));
  assert.ok(page.includes('<ProfilePortfolio profile={data} email={profile.email} owner />'));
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
