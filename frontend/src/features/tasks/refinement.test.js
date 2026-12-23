import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { readMyTasksFilters, myTasksReturn } from './myTasksNavigation.js';

let server; let Item; let Detail;
before(async () => {
  server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  Item = (await server.ssrLoadModule('/src/features/tasks/PersonalTaskItem.jsx')).default;
  Detail = (await server.ssrLoadModule('/src/features/tasks/PersonalTaskItem.jsx')).PersonalTaskDetail;
});
after(async () => { await server?.close(); });
const render = (task, props = {}) => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Item, {
  task, asOf: '2026-12-23T10:00:00Z', onDetails() {}, onStatus() {}, ...props,
})));
const base = { _id: '000000000000000000000001', title: 'Công việc <script>alert(1)</script> '.repeat(20), status: 'todo', dueDate: '2026-12-22T10:00:00Z', description: 'Mô tả dài '.repeat(80) };

test('FR01/03 task card escapes long data, retains details/status action and removes board link', () => {
  const html = render(base);
  assert.ok(html.includes('&lt;script&gt;')); assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('line-clamp-2')); assert.ok(html.includes('overflow-wrap:anywhere'));
  assert.ok(html.includes('Xem chi tiết')); assert.ok(html.includes('Nhận việc'));
  assert.ok(!html.includes('/board')); assert.ok(!html.includes('Xem bảng công việc'));
});
test('FR02/03 overdue, upcoming, completed and legacy missing dates render safely', () => {
  assert.ok(render(base).includes('Quá hạn'));
  assert.ok(render({ ...base, dueDate: '2026-12-24T10:00:00Z' }).includes('Sắp đến hạn'));
  const done = render({ ...base, status: 'done' });
  assert.ok(done.includes('personal-task--completed')); assert.ok(!done.includes('Quá hạn')); assert.ok(!done.includes('Nhận việc'));
  const missing = render({ ...base, dueDate: null, description: '' });
  assert.ok(missing.includes('Chưa bổ sung thời hạn')); assert.ok(!missing.includes('1970')); assert.ok(!missing.includes('Invalid Date'));
});
test('FR02 old no-deadline URLs normalize to supported filters', () => {
  assert.equal(readMyTasksFilters(new URLSearchParams('deadline=none')).deadline, '');
  assert.equal(myTasksReturn('/my-tasks?deadline=none'), '/my-tasks');
  assert.equal(readMyTasksFilters(new URLSearchParams('deadline=due_soon')).deadline, 'due_soon');
});

test('Task footer preserves the 72-hour boundary, timestamp and independent status', () => {
  const boundary = render({ ...base, dueDate: '2026-12-26T10:00:00Z' });
  assert.ok(boundary.includes('Sắp đến hạn')); assert.ok(boundary.includes('Cần làm'));
  assert.ok(boundary.includes('dateTime="2026-12-26T10:00:00.000Z"'));
  const later = render({ ...base, dueDate: '2026-12-26T10:00:01Z' });
  assert.ok(!later.includes('Sắp đến hạn')); assert.ok(!later.includes('Quá hạn'));
  assert.ok(!boundary.includes('lg:grid-cols-'));
  assert.ok(boundary.indexOf('task-deadline') > boundary.indexOf('<footer'));
});

test('Task actions preserve busy/disabled states and context navigation restrictions', () => {
  const team = { _id: '000000000000000000000002', name: 'Đội', hackathon: { _id: '000000000000000000000003', title: 'Hackathon dài '.repeat(30), archived: false } };
  const task = { ...base, team };
  const html = render(task);
  assert.ok(html.includes(`href="/teams/${team._id}"`));
  assert.ok(html.includes(`href="/hackathons/${team.hackathon._id}"`));
  assert.ok(!render(task, { disabled: true }).includes('href='));
  assert.ok(!render({ ...task, team: { ...team, hackathon: { ...team.hackathon, archived: true } } }).includes('href="/hackathons/'));
  assert.ok(render(task, { busyId: task._id }).includes('aria-busy="true"'));
  assert.ok(render(task, { busyId: 'other' }).includes('disabled=""'));
  assert.ok(render({ ...base, status: 'in_progress' }).includes('Gửi duyệt'));
  for (const status of ['in_review', 'done']) {
    assert.ok(!render({ ...base, status }).includes('Nhận việc'));
    assert.ok(!render({ ...base, status }).includes('Gửi duyệt'));
  }
});

test('Compact review summary keeps full feedback available in details', () => {
  const task = { ...base, status: 'done', lastReviewDecision: 'approved', reviewComment: 'Phản hồi đầy đủ '.repeat(80) };
  const card = render(task);
  assert.ok(card.includes('task-review-summary'));
  assert.ok(card.includes('Phản hồi: Đã chấp nhận'));
  assert.ok(!render(base).includes('task-review-summary'));
  const detail = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Detail, {
    task, asOf: '2026-12-23T10:00:00Z', onClose() {}, fallbackFocus: { current: null },
  })));
  assert.ok(detail.includes(task.reviewComment));
  assert.ok(detail.includes(task.description));
  assert.ok(detail.includes(task.title.replaceAll('<', '&lt;').replaceAll('>', '&gt;')));
});
