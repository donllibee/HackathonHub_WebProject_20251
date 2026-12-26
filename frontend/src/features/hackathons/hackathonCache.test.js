import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CACHE_KEY, MAX_LIST_ENTRIES, cacheHackathonDetail, cacheHackathonList, getCachedHackathon,
  getCachedHackathonList, getDefaultStorage, isCacheFallbackError, paramsKey, readCache,
} from './hackathonCache.js';

class MemoryStorage {
  constructor() { this.data = new Map(); this.failNextWrites = 0; }
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) {
    if (this.failNextWrites > 0) { this.failNextWrites--; const error = new Error('QuotaExceededError'); error.name = 'QuotaExceededError'; throw error; }
    this.data.set(key, String(value));
  }
  removeItem(key) { this.data.delete(key); }
}

const item = (id, overrides = {}) => ({
  _id: id, title: `Hackathon ${id}`, organizer: 'Org', topic: 'AI', location: 'Online',
  description: 'Mô tả', format: 'online', registrationDeadline: '2030-01-10T00:00:00.000Z',
  startDate: '2030-01-11T00:00:00.000Z', endDate: '2030-01-12T00:00:00.000Z',
  registrationUrl: `https://example.test/${id}`, sourceUrl: `https://example.test/${id}`,
  ...overrides,
});
const listData = (items, overrides = {}) => ({ items, total: items.length, page: 1, limit: 12, ...overrides });

test('stores list and detail data in localStorage and serves fallbacks after reload', () => {
  const storage = new MemoryStorage();
  const first = item('a');
  const data = listData([first]);
  assert.equal(cacheHackathonList({ q: 'AI', page: '1' }, data, { storage, now: 5000 }), true);
  assert.ok(storage.getItem(CACHE_KEY).includes('"version":1'));

  const cachedList = getCachedHackathonList({ page: '1', q: 'AI' }, { storage });
  assert.deepEqual(cachedList.data, data);
  assert.equal(cachedList.savedAt, 5000);

  const cachedDetail = getCachedHackathon('a', { storage });
  assert.deepEqual(cachedDetail.item, first);
  assert.equal(cachedDetail.savedAt, 5000);
});

test('detail refresh updates both catalog and cached list copies', () => {
  const storage = new MemoryStorage();
  cacheHackathonList({}, listData([item('a', { title: 'Old title' })]), { storage, now: 1000 });
  const fresh = item('a', { title: 'Fresh title', description: 'Fresh description' });
  cacheHackathonDetail(fresh, { storage, now: 2000 });
  assert.equal(getCachedHackathon('a', { storage }).item.title, 'Fresh title');
  assert.equal(getCachedHackathonList({}, { storage }).data.items[0].title, 'Fresh title');
  assert.equal(getCachedHackathonList({}, { storage }).savedAt, 1000);
});

test('derives offline list, filtering, sorting and pagination from the catalog when no exact query was cached', () => {
  const storage = new MemoryStorage();
  const items = [
    item('b', { title: 'AI Web', topic: 'Web', format: 'online', startDate: '2030-03-01T00:00:00.000Z', registrationDeadline: '2030-02-01T00:00:00.000Z' }),
    item('a', { title: 'AI Lab', topic: 'AI', format: 'online', startDate: '2030-01-01T00:00:00.000Z', registrationDeadline: '2030-01-20T00:00:00.000Z' }),
    item('c', { title: 'AI Offline', topic: 'AI', format: 'offline', startDate: '2030-02-01T00:00:00.000Z', registrationDeadline: '2025-01-01T00:00:00.000Z' }),
    item('d', { title: 'Archived AI', topic: 'AI', archived: true, startDate: '2029-01-01T00:00:00.000Z' }),
  ];
  cacheHackathonList({}, listData(items), { storage, now: 3000 });
  const now = new Date('2026-01-01T00:00:00.000Z');
  const filtered = getCachedHackathonList({ q: 'ai', format: 'online', openOnly: 'true', page: '1', limit: '1' }, { storage, now });
  assert.equal(filtered.data.total, 2);
  assert.deepEqual(filtered.data.items.map(entry => entry._id), ['a']);
  assert.equal(filtered.data.limit, 1);
  const page2 = getCachedHackathonList({ q: 'ai', format: 'online', openOnly: 'true', page: '2', limit: '1' }, { storage, now });
  assert.deepEqual(page2.data.items.map(entry => entry._id), ['b']);
  const withArchived = getCachedHackathonList({ q: 'archived' }, { storage, now });
  assert.equal(withArchived.data.total, 0);
});

test('corrupted, wrong-version or unavailable browser storage is ignored without throwing', () => {
  const storage = new MemoryStorage();
  storage.setItem(CACHE_KEY, '{broken json');
  assert.equal(getCachedHackathonList({}, { storage }), null);
  storage.setItem(CACHE_KEY, JSON.stringify({ version: 99, catalog: { a: { item: item('a') } }, lists: {} }));
  assert.equal(getCachedHackathon('a', { storage }), null);

  const throwing = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('SecurityError'); },
  };
  assert.equal(getCachedHackathonList({}, { storage: throwing }), null);
  assert.equal(cacheHackathonList({}, listData([item('a')]), { storage: throwing }), false);
  assert.equal(cacheHackathonDetail(item('a'), { storage: throwing }), false);
  assert.equal(getCachedHackathonList({}, { storage: null }), null);
  assert.equal(cacheHackathonList({}, listData([item('a')]), { storage: null }), false);
});

test('prunes old list entries and keeps the newest entries', () => {
  const storage = new MemoryStorage();
  for (let index = 0; index < MAX_LIST_ENTRIES + 5; index++) {
    cacheHackathonList({ page: String(index + 1) }, listData([item(`i${index}`)]), { storage, now: 1000 + index });
  }
  const cache = readCache(storage);
  assert.equal(Object.keys(cache.lists).length, MAX_LIST_ENTRIES);
  assert.ok(!Object.values(cache.lists).some(entry => entry.savedAt === 1000));
  assert.ok(Object.values(cache.lists).some(entry => entry.savedAt === 1000 + MAX_LIST_ENTRIES + 4));
});

test('retries once with a trimmed cache after a quota error and never throws', () => {
  const storage = new MemoryStorage();
  storage.failNextWrites = 1;
  assert.equal(cacheHackathonList({}, listData([item('a')]), { storage, now: 1000 }), true);
  assert.equal(getCachedHackathon('a', { storage }).item._id, 'a');
});

test('query keys are stable and fallback errors cover network, timeout and 5xx only', () => {
  assert.equal(paramsKey({ q: 'AI', page: '1' }), paramsKey({ page: '1', q: 'AI' }));
  assert.equal(paramsKey({ q: 'AI', topic: '' }), paramsKey({ q: 'AI' }));
  assert.equal(paramsKey({}), '__all__');
  assert.equal(isCacheFallbackError(new Error('network')), true);
  assert.equal(isCacheFallbackError({ response: { status: 502 } }), true);
  assert.equal(isCacheFallbackError({ response: { status: 503 } }), true);
  assert.equal(isCacheFallbackError({ response: { status: 404 } }), false);
  assert.equal(isCacheFallbackError({ response: { status: 401 } }), false);
  assert.equal(isCacheFallbackError({ code: 'ERR_CANCELED', name: 'CanceledError' }), false);
  assert.equal(typeof getDefaultStorage(), 'object');
});
