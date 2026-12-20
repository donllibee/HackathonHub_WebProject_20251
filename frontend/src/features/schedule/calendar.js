import { taskStatuses } from '../tasks/taskStatus.js';

// Pure helpers for the tracked-hackathon calendar. Dates are stored as UTC
// ISO strings and grouped by the browser's local calendar day.
import { registrationStatuses, normalizeRegistrationStatus } from '../registrations/registrationStatus.js';
export const statusLabels = registrationStatuses;
export const eventTypes = { registration_deadline: { label: 'Hạn đăng ký', short: 'Hạn đăng ký' } };
const typeOrder = { registration_deadline: 0, task_deadline: 1 };

export function monthRange(year, month) {
  return {
    dueFrom: new Date(year, month, 1).toISOString(),
    dueTo: new Date(year, month + 1, 1).toISOString(),
  };
}

export function dateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function currentMonth(now = new Date()) {
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function addMonths(cursor, delta) {
  const date = new Date(cursor.year, cursor.month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function buildMonthCells(year, month) {
  const first = new Date(year, month, 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - mondayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    return {
      date,
      key: dateKey(date),
      day: date.getDate(),
      inMonth: date.getFullYear() === year && date.getMonth() === month,
    };
  });
}

export function buildEvents(items = [], teams = [], tasks = []) {
  const events = new Map();
  const teamItems = teams.map(team => ({ hackathon: team.hackathon, teamId: team._id, teamName: team.name }));
  // Saved records go last so their explicit registration status wins.
  for (const item of [...teamItems, ...(items || [])]) {
    const hackathon = item?.hackathon;
    if (!hackathon || !hackathon._id) continue;
    const status = item.teamId ? null : Object.hasOwn(statusLabels, normalizeRegistrationStatus(item.status)) ? normalizeRegistrationStatus(item.status) : 'saved';
    for (const field of ['registrationDeadline']) {
      const raw = hackathon[field];
      if (!raw) continue;
      const date = new Date(raw);
      if (Number.isNaN(date.getTime())) continue;
      const type = 'registration_deadline';
      const key = `${hackathon._id}:${type}`;
      const previous = events.get(key);
      events.set(key, {
        key,
        category: 'hackathon',
        teamId: item.teamId || previous?.teamId || '',
        teamName: item.teamName || previous?.teamName || '',
        hackathonId: hackathon._id,
        registrationId: item.registrationId || item._id || '',
        status,
        statusLabel: status ? statusLabels[status] : '',
        type,
        typeLabel: eventTypes[type].label,
        typeShort: eventTypes[type].short,
        title: hackathon.title || 'Cuộc thi',
        archived: Boolean(hackathon.archived),
        registrationUrl: hackathon.registrationUrl || '',
        date,
        dateKey: dateKey(date),
        href: hackathon.archived ? null : `/hackathons/${encodeURIComponent(hackathon._id)}`,
      });
    }
  }
  for (const task of tasks) {
    if (!task?._id || !task.dueDate) continue;
    const date = new Date(task.dueDate);
    if (Number.isNaN(date.getTime())) continue;
    const key = `task:${task._id}:task_deadline`;
    events.set(key, {
      key, category: 'task', type: 'task_deadline', typeLabel: 'Hạn công việc', typeShort: 'Hạn việc',
      taskId: task._id, teamId: task.teamId, teamName: task.team?.name || '',
      hackathonId: task.team?.hackathon?._id || '', archived: Boolean(task.team?.hackathon?.archived),
      status: task.status, statusLabel: taskStatuses[task.status] || task.status,
      title: task.title || 'Công việc', date, dateKey: dateKey(date),
      href: task.teamId ? `/teams/${encodeURIComponent(task.teamId)}/board` : '/my-tasks',
    });
  }
  return [...events.values()].sort((a, b) => a.date - b.date
    || typeOrder[a.type] - typeOrder[b.type]
    || a.title.localeCompare(b.title, 'vi') || a.key.localeCompare(b.key));
}

export function eventsByDay(events = []) {
  const map = new Map();
  for (const event of events) {
    if (!map.has(event.dateKey)) map.set(event.dateKey, []);
    map.get(event.dateKey).push(event);
  }
  return map;
}

export function monthEvents(events = [], year, month) {
  return events.filter(event => event.date.getFullYear() === year && event.date.getMonth() === month);
}

export function formatTime(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatDayHeading(date) {
  const weekdays = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  return `${weekdays[date.getDay()]}, ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}
