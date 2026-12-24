import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { readMyTasksFilters, myTasksReturn } from './myTasksNavigation.js';

let server; let Item; let Detail; let Modal;
before(async () => {
  server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  Modal = (await server.ssrLoadModule('/src/features/tasks/TaskDetailModal.jsx')).default;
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
  assert.ok(html.includes('aria-haspopup="dialog"')); assert.ok(!html.includes('Nhận việc')); assert.ok(!html.includes(base.description));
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
  assert.ok(!boundary.includes('<footer'));
});

test('Compact card has no links or inline actions and disables during stale reads/mutations', () => {
  const task = { ...base, team: { _id: '000000000000000000000002', name: 'Team', hackathon: { title: 'Hackathon', archived: true } } };
  const html = render(task); assert.ok(html.includes('Đã lưu trữ')); assert.ok(!html.includes('href='));
  assert.ok(render(task, { disabled: true }).includes('disabled=""'));
  assert.ok(render(task, { busyId: 'other' }).includes('disabled=""'));
  for (const status of ['todo', 'in_progress', 'in_review', 'done']) assert.ok(!render({ ...task, status }).includes('Gửi duyệt'));
});

test('Compact review summary keeps full feedback available in details', () => {
  const task = { ...base, status: 'done', lastReviewDecision: 'approved', reviewComment: 'Phản hồi đầy đủ '.repeat(80) };
  const card = render(task);
  assert.ok(!card.includes(task.reviewComment));
  assert.ok(card.includes('Đã chấp nhận'));
  assert.ok(!render(base).includes('task-review-summary'));
  const detail = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Detail, {
    task, asOf: '2026-12-23T10:00:00Z', onClose() {}, fallbackFocus: { current: null },
  })));
  assert.ok(detail.includes(task.reviewComment));
  assert.ok(detail.includes(task.description));
  assert.ok(detail.includes(task.title.replaceAll('<', '&lt;').replaceAll('>', '&gt;')));
});

test('MyTasks modal exposes only assigned task transitions and context links', () => {
  for (const [status, action] of [['todo', 'Nhận việc'], ['in_progress', 'Gửi duyệt'], ['in_review', null], ['done', null]]) {
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Detail, { task: { ...base, status }, fallbackFocus: { current: null }, onClose() {}, onStatus() {} })));
    if (action) assert.ok(html.includes(action)); else { assert.ok(!html.includes('Nhận việc')); assert.ok(!html.includes('Gửi duyệt')); }
    assert.ok(html.includes('task-detail-modal')); assert.ok(html.includes('aria-modal="true"'));
    for (const forbidden of ['Xóa Task', 'Duyệt Task', 'Mở lại', 'Sửa Task']) assert.ok(!html.includes(forbidden));
  }
});

test('Shared modal standardizes headers, metadata, feedback, dates and conditional context links', () => {
  const task = { ...base, reviewComment: '<feedback>', lastReviewDecision: 'rejected', createdAt: '2026-12-24T00:00:00Z', team: { _id: '000000000000000000000002', name: 'Team', hackathon: { _id: '000000000000000000000003', title: 'Hackathon', archived: false } } };
  const renderModal = props => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Modal, { task, assignee: 'Bạn', asOf: '2026-12-24T00:00:00Z', 'aria-labelledby': 'title', onClose() {}, ...props })));
  const html = renderModal({ allowNavigation: true, footer: React.createElement('button', null, 'Action') });
  for (const label of ['Người nhận nhiệm vụ', 'Đội thi', 'Hackathon', 'Hạn hoàn thành', 'Mô tả', 'Phản hồi duyệt gần nhất', 'Quá hạn', 'task-detail-actions', 'Đóng chi tiết Task']) assert.ok(html.includes(label));
  assert.ok(html.includes('&lt;feedback&gt;')); assert.ok(html.includes('dateTime="2026-12-24T00:00:00.000Z"'));
  assert.ok(html.includes('href="/teams/')); assert.ok(!renderModal({ busy: true, allowNavigation: true }).includes('href='));
  assert.ok(renderModal({ busy: true }).includes('disabled=""'));
  assert.ok(!renderModal({ showDetails: false }).includes('task-detail-metadata'));
  assert.ok(!renderModal({ showFeedback: false }).includes('&lt;feedback&gt;'));
});
