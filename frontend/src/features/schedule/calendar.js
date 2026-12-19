// Pure helpers for the tracked-hackathon calendar. Dates are stored as UTC
// ISO strings and grouped by the browser's local calendar day.
export const statusLabels = { saved: 'Đã lưu', preparing: 'Đang chuẩn bị', registered: 'Đã đăng ký' };
export const eventTypes = {
  deadline: { label: 'Hạn đăng ký', short: 'Hạn ĐK' },
  start: { label: 'Bắt đầu', short: 'Bắt đầu' },
  end: { label: 'Kết thúc', short: 'Kết thúc' },
};
const typeOrder = { deadline: 0, start: 1, end: 2 };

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

export function buildEvents(items = []) {
  const events = [];
  for (const item of items || []) {
    const hackathon = item?.hackathon;
    if (!hackathon || !hackathon._id) continue;
    const status = Object.hasOwn(statusLabels, item.status) ? item.status : 'saved';
    for (const field of ['registrationDeadline', 'startDate', 'endDate']) {
      const raw = hackathon[field];
      if (!raw) continue;
      const date = new Date(raw);
      if (Number.isNaN(date.getTime())) continue;
      const type = field === 'registrationDeadline' ? 'deadline' : field === 'startDate' ? 'start' : 'end';
      events.push({
        key: `${hackathon._id}:${type}`,
        hackathonId: hackathon._id,
        registrationId: item.registrationId || item._id || '',
        status,
        statusLabel: statusLabels[status],
        type,
        typeLabel: eventTypes[type].label,
        typeShort: eventTypes[type].short,
        title: hackathon.title || 'Cuộc thi',
        archived: Boolean(hackathon.archived),
        registrationUrl: hackathon.registrationUrl || '',
        date,
        dateKey: dateKey(date),
      });
    }
  }
  return events.sort((a, b) => a.date - b.date
    || typeOrder[a.type] - typeOrder[b.type]
    || a.title.localeCompare(b.title, 'vi'));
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
