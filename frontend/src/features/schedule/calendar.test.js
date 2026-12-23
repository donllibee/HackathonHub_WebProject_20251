import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addMonths, buildEvents, buildMonthCells, currentMonth, dateKey, eventsByDay, formatDayHeading,
  formatTime, monthEvents, statusLabels,
} from './calendar.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const localIso = (year, month, day, hour = 9, minute = 0) => new Date(year, month, day, hour, minute).toISOString();

test('buildMonthCells starts each week on Monday and spans six weeks with in-month flags', () => {
  const december = buildMonthCells(2026, 11);
  assert.equal(december.length, 42);
  assert.equal(december[0].key, '2026-11-30');
  assert.equal(december[0].inMonth, false);
  assert.equal(december[1].key, '2026-12-01');
  assert.equal(december[1].inMonth, true);
  assert.equal(december[41].key, '2027-01-10');
  assert.equal(december[41].inMonth, false);
  for (let index = 0; index < december.length; index += 7) assert.equal(december[index].date.getDay(), 1);
  assert.equal(december.filter(cell => cell.inMonth).length, 31);

  const november = buildMonthCells(2026, 10); // Starts on Sunday; grid begins Monday 26 Oct.
  assert.equal(november[0].key, '2026-10-26');
  assert.equal(november[6].key, '2026-11-01');
  assert.equal(november[6].inMonth, true);
});

test('buildEvents creates only registration deadlines, defaults legacy status, skips invalid references and sorts', () => {
  const items = [
    { registrationId: 'r1', status: 'preparing', hackathon: { _id: 'h1', title: 'AI', archived: false, registrationDeadline: localIso(2026, 11, 10), startDate: localIso(2026, 11, 12), endDate: localIso(2026, 11, 12), registrationUrl: 'https://example.test' } },
    { registrationId: 'r2', status: 'unknown', hackathon: { _id: 'h2', title: 'Web', archived: true, registrationDeadline: localIso(2026, 11, 10, 10), startDate: localIso(2026, 11, 11), endDate: null, registrationUrl: '' } },
    { registrationId: 'r3', status: 'registered', hackathon: null },
    { registrationId: 'r4', status: 'registered', hackathon: { _id: 'h3', title: 'Broken', registrationDeadline: 'not-a-date', startDate: localIso(2026, 11, 15), endDate: undefined } },
  ];
  const events = buildEvents(items);
  assert.deepEqual(events.map(event => `${event.hackathonId}:${event.type}`),
    ['h1:registration_deadline', 'h2:registration_deadline']);
  assert.equal(events[0].dateKey, '2026-12-10');
  assert.equal(events[0].status, 'saved');
  assert.equal(events[0].statusLabel, 'Đã lưu');
  assert.equal(events[0].typeLabel, 'Hạn đăng ký');
  assert.equal(events[0].typeShort, 'Hạn đăng ký');
  assert.equal(events[0].registrationId, 'r1');
  assert.equal(formatTime(events[0].date), '09:00');
  assert.equal(events[1].status, 'saved');
  assert.equal(events[1].statusLabel, statusLabels.saved);
  assert.equal(events[1].archived, true);
  assert.equal(events[0].href, '/hackathons/h1');
  assert.equal(events[1].href, null);
  assert.equal(buildEvents().length, 0);
  const tasks = ['todo', 'in_progress', 'in_review', 'done'].map((status, i) => ({ _id: `t${i}`, status, title: status, dueDate: localIso(2026, 11, 10, 11 + i), teamId: 'team' }));
  const combined = buildEvents(items, [{ _id: 'team', name: 'Shared', hackathon: items[0].hackathon }], [...tasks, { _id: 'invalid', dueDate: 'bad' }, { _id: 'missing' }]);
  assert.equal(combined.length, 6); // Saved + Team same hackathon is one event.
  assert.equal(combined[0].teamId, 'team'); assert.equal(combined[0].registrationId, 'r1');
  assert.deepEqual(combined.filter(e => e.category === 'task').map(e => e.status), ['todo', 'in_progress', 'in_review', 'done']);
  assert.ok(combined.filter(e => e.category === 'task').every(e => e.href === '/teams/team/board'));
});

test('event grouping and month filtering use the local calendar day', () => {
  const events = buildEvents([
    { status: 'saved', hackathon: { _id: 'h1', title: 'AI', registrationDeadline: localIso(2026, 11, 31, 23, 30), startDate: localIso(2027, 0, 2, 8), endDate: null } },
  ], [], [{ _id: 'task', title: 'Next year', status: 'todo', dueDate: localIso(2027, 0, 2, 8) }]);
  const byDay = eventsByDay(events);
  assert.deepEqual([...byDay.keys()], ['2026-12-31', '2027-01-02']);
  assert.equal(byDay.get('2026-12-31').length, 1);
  assert.equal(monthEvents(events, 2026, 11).length, 1);
  assert.equal(monthEvents(events, 2027, 0).length, 1);
  assert.equal(monthEvents(events, 2026, 10).length, 0);
});

test('month navigation and Vietnamese headings handle year boundaries', () => {
  assert.deepEqual(currentMonth(new Date(2026, 11, 19)), { year: 2026, month: 11 });
  assert.deepEqual(addMonths({ year: 2026, month: 11 }, 1), { year: 2027, month: 0 });
  assert.deepEqual(addMonths({ year: 2027, month: 0 }, -1), { year: 2026, month: 11 });
  assert.equal(formatDayHeading(new Date(2026, 11, 19)), 'Thứ bảy, 19/12/2026');
  assert.equal(formatDayHeading(new Date(2026, 11, 20)), 'Chủ nhật, 20/12/2026');
  assert.equal(dateKey(new Date(2026, 0, 5)), '2026-01-05');
});

test('calendar route is protected and reachable from signed-in navigation; API uses /schedule', () => {
  const app = read('../../App.jsx');
  const scheduleRoute = app.indexOf('<Route path="schedule"');
  const protectedBlock = app.indexOf('<Route element={<ProtectedRoute />}><Route element={<OnboardingGuard />}>');
  assert.ok(protectedBlock >= 0 && scheduleRoute > protectedBlock);
  assert.ok(scheduleRoute < app.indexOf('</Route></Route>', protectedBlock));
  assert.ok(app.includes('<Route path="my-tasks" element={<MyTasks />} />'));
  assert.ok(app.includes("import Schedule from './pages/Schedule.jsx'"));
  assert.ok(read('../../components/Navbar.jsx').includes("['/schedule', 'Lịch', 'schedule']"));
  assert.ok(read('../../api/registrations.js').includes("client.get('/schedule', { signal })"));
  const page = read('../../pages/Schedule.jsx');
  assert.ok(page.includes('loadCalendar(range, controller.signal, isCurrent)'));
  assert.ok(page.includes('<ErrorMessage message={state.error} onRetry='));
  assert.ok(page.includes('Không có sự kiện trong ngày này.'));
  assert.ok(page.includes('sessionId.current === generation'));
  assert.ok(page.includes('hidden overflow-x-auto md:block'));
  assert.ok(!page.includes('dangerouslySetInnerHTML'));
});
