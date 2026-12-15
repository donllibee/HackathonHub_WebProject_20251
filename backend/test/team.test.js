const test = require('node:test');
const assert = require('node:assert/strict');
const { taskInput, body, text } = require('../src/utils/teamInput');
test('Task rejects invalid calendar, overposting, missing assignee and status mutations with extra fields', () => {
  const base = { title: 'Task', assigneeId: '507f1f77bcf86cd799439011', dueDate: '2020-01-01T00:00:00Z' };
  for (const input of [{ ...base, dueDate: '2026-02-30T00:00:00Z' }, { ...base, teamId: base.assigneeId }, { title: 'Missing fields' }, { ...base, status: null }, { ...base, title: ' ' }]) assert.throws(() => taskInput(input), { status: 400 });
  assert.throws(() => taskInput({ status: 'done', assigneeId: base.assigneeId }, true, true), { status: 400 });
  assert.equal(taskInput(base).dueDate, base.dueDate);
  assert.throws(() => body({ leaderId: 'spoof' }, ['name', 'hackathonId']), { status: 400 });
  assert.throws(() => text('a'.repeat(101), 100), { status: 400 });
});
