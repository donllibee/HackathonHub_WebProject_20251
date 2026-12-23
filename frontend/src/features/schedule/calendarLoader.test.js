import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

let server, loadCalendar;
const api = globalThis.__calendarApi = {};
const tasks = length => Array.from({ length }, (_, i) => ({ _id: `t${i}`, dueDate: '2026-12-10T00:00:00Z' }));
const range = { dueFrom: '2026-12-01T00:00:00Z', dueTo: '2027-01-01T00:00:00Z' };
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
before(async () => {
  server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), appType: 'custom',
    server: { middlewareMode: true, hmr: false }, plugins: [{ name: 'calendar-api-boundary', enforce: 'pre', transform(code, id) {
      if (!id.replaceAll('\\', '/').endsWith('/features/schedule/loadCalendar.js')) return;
      return code.replace(/import \{ (getSchedule|getMyTasks|teamsApi) \} from '[^']+';/g,
        (_, name) => name === 'teamsApi' ? 'const teamsApi = { list: (...args) => globalThis.__calendarApi.teams(...args) };'
          : `const ${name} = (...args) => globalThis.__calendarApi.${name}(...args);`);
    } }] });
  loadCalendar = (await server.ssrLoadModule('/src/features/schedule/loadCalendar.js')).default;
});
after(async () => { await server?.close(); delete globalThis.__calendarApi; });

test('CQ1-07 Calendar loader merges all three sources and every task page (>50), preserves range/signal', async () => {
  const controller = new AbortController(), all = tasks(51), calls = [];
  api.getSchedule = async signal => { assert.equal(signal, controller.signal); return [{ registrationId: 'r' }]; };
  api.teams = async signal => { assert.equal(signal, controller.signal); return [{ _id: 'team' }]; };
  api.getMyTasks = async (query, signal) => {
    calls.push(query); assert.equal(signal, controller.signal);
    assert.deepEqual(query, { ...range, sort: 'due_asc', limit: 50, page: calls.length });
    return { items: all.slice((query.page - 1) * 50, query.page * 50), total: 51, page: query.page, limit: 50 };
  };
  assert.deepEqual(await loadCalendar(range, controller.signal, () => true), { saved: [{ registrationId: 'r' }], teams: [{ _id: 'team' }], tasks: all });
  assert.equal(calls.length, 2);
});
test('CQ1-07 Calendar loader rescans inconsistent/duplicate pages once and rejects repeated inconsistency', async () => {
  let attempts = 0, taskReads = 0;
  api.getSchedule = async () => { attempts++; return []; }; api.teams = async () => [];
  api.getMyTasks = async query => {
    taskReads++;
    if (query.page === 1) return { items: tasks(50), total: 51, page: 1, limit: 50 };
    return { items: attempts === 1 ? [{ _id: 't0' }] : [{ _id: 't50' }], total: 51, page: 2, limit: 50 };
  };
  const result = await loadCalendar(range, new AbortController().signal, () => true);
  assert.equal(result.tasks.length, 51); assert.equal(attempts, 2); assert.equal(taskReads, 4);
  attempts = 0;
  api.getMyTasks = async query => ({ items: query.page === 1 ? tasks(50) : [], total: query.page === 1 ? 51 : 50, page: query.page, limit: 50 });
  await assert.rejects(loadCalendar(range, new AbortController().signal, () => true), /thay đổi/); assert.equal(attempts, 2);
});
test('CQ1-07 Calendar loader rejects malformed/error data and does not return partial results', async () => {
  api.getSchedule = async () => []; api.teams = async () => [];
  for (const data of [{ items: [], total: -1, page: 1, limit: 50 }, { items: [], total: 0, page: 2, limit: 50 }]) {
    api.getMyTasks = async () => data;
    await assert.rejects(loadCalendar(range, new AbortController().signal, () => true), /không hợp lệ/);
  }
  api.getMyTasks = async () => ({ items: [], total: 0, page: 1, limit: 50 }); api.teams = async () => null;
  await assert.rejects(loadCalendar(range, new AbortController().signal, () => true), /không hợp lệ/);
  api.teams = async () => { throw new Error('offline'); };
  await assert.rejects(loadCalendar(range, new AbortController().signal, () => true), /offline/);
});
test('CQ1-07 Calendar loader invalidates aborted and changed-session responses before publishing', async () => {
  for (const mode of ['abort', 'session']) {
    const controller = new AbortController(), pending = deferred(); let current = true, published = false;
    api.getSchedule = async () => []; api.teams = async () => [];
    api.getMyTasks = () => pending.promise;
    const loading = loadCalendar(range, controller.signal, () => current).then(value => { published = true; return value; });
    if (mode === 'abort') controller.abort(); else current = false;
    pending.resolve({ items: [], total: 0, page: 1, limit: 50 });
    await assert.rejects(loading, /cancelled/); assert.equal(published, false);
  }
});
