import { getSchedule } from '../../api/registrations.js';
import { teamsApi } from '../../api/teams.js';
import { getMyTasks } from '../../api/myTasks.js';

// Offset pages are deterministic on unchanged data, not a cross-page snapshot.
async function readTasks(range, signal, isCurrent) {
  const items = [];
  const ids = new Set();
  let total;
  for (let page = 1; ; page++) {
    if (signal.aborted || !isCurrent()) throw new Error('Calendar request cancelled.');
    const data = await getMyTasks({ ...range, sort: 'due_asc', limit: 50, page }, signal);
    if (signal.aborted || !isCurrent()) throw new Error('Calendar request cancelled.');
    if (!Array.isArray(data?.items) || !Number.isSafeInteger(data.total) || data.total < 0
      || data.page !== page || data.limit !== 50) throw new Error('Dữ liệu lịch không hợp lệ. Hãy thử lại.');
    total ??= data.total;
    const expected = Math.min(50, Math.max(0, total - (page - 1) * 50));
    if (data.total !== total || data.items.length !== expected) return null;
    for (const item of data.items) {
      if (!item?._id || ids.has(item._id)) return null;
      ids.add(item._id);
      items.push(item);
    }
    if (items.length === total) return items;
  }
}

export default async function loadCalendar(range, signal, isCurrent) {
  // One bounded rescan when pagination exposes concurrent dataset changes.
  for (let attempt = 0; attempt < 2; attempt++) {
    const [saved, teams, tasks] = await Promise.all([
      getSchedule(signal), teamsApi.list(signal), readTasks(range, signal, isCurrent),
    ]);
    if (signal.aborted || !isCurrent()) throw new Error('Calendar request cancelled.');
    if (!Array.isArray(saved) || !Array.isArray(teams)) throw new Error('Dữ liệu lịch không hợp lệ. Hãy thử lại.');
    if (tasks) return { saved, teams, tasks };
  }
  throw new Error('Dữ liệu lịch đã thay đổi khi tải. Hãy thử lại.');
}
