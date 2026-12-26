// Public Hackathon data cache backed by localStorage. localStorage is shared by
// Chrome and Firefox, survives reloads, and keeps the fallback synchronous.
export const CACHE_KEY = 'hh:hackathon-cache:v1';
export const CACHE_VERSION = 1;
export const MAX_LIST_ENTRIES = 20;
export const MAX_CATALOG_ITEMS = 500;
export const MAX_CACHE_CHARS = 1500000;

function emptyCache() {
  return { version: CACHE_VERSION, updatedAt: 0, catalog: {}, lists: {} };
}

export function getDefaultStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch { /* Storage access can throw when blocked by browser privacy settings. */ }
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  } catch { /* Ignore unavailable storage. */ }
  return null;
}

export function isValidHackathon(item) {
  return Boolean(item && typeof item === 'object' && typeof item._id === 'string' && item._id.trim());
}

function isValidListData(data) {
  return Boolean(data && typeof data === 'object'
    && Array.isArray(data.items)
    && Number.isFinite(Number(data.total))
    && Number.isFinite(Number(data.page))
    && Number.isFinite(Number(data.limit)));
}

function normalizeEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const savedAt = Number(entry.savedAt);
  return { savedAt: Number.isFinite(savedAt) && savedAt > 0 ? savedAt : 0 };
}

function normalizeCache(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== CACHE_VERSION) return emptyCache();
  const cache = emptyCache();
  cache.updatedAt = Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : 0;
  if (raw.catalog && typeof raw.catalog === 'object' && !Array.isArray(raw.catalog)) {
    for (const entry of Object.values(raw.catalog)) {
      const meta = normalizeEntry(entry);
      if (!meta || !isValidHackathon(entry.item)) continue;
      cache.catalog[entry.item._id] = { item: entry.item, savedAt: meta.savedAt };
    }
  }
  if (raw.lists && typeof raw.lists === 'object' && !Array.isArray(raw.lists)) {
    for (const [key, entry] of Object.entries(raw.lists)) {
      const meta = normalizeEntry(entry);
      if (!meta || !isValidListData(entry.data)) continue;
      cache.lists[key] = {
        savedAt: meta.savedAt,
        data: {
          items: entry.data.items.filter(isValidHackathon),
          total: Number(entry.data.total),
          page: Number(entry.data.page),
          limit: Number(entry.data.limit),
        },
      };
    }
  }
  return cache;
}

export function readCache(storage = getDefaultStorage()) {
  if (!storage) return emptyCache();
  try {
    const raw = storage.getItem(CACHE_KEY);
    if (!raw) return emptyCache();
    return normalizeCache(JSON.parse(raw));
  } catch {
    // Corrupted JSON or blocked storage must not break the page.
    return emptyCache();
  }
}

function entriesByNewest(object) {
  return Object.entries(object).sort((left, right) => right[1].savedAt - left[1].savedAt);
}

function pruneCache(cache) {
  const lists = entriesByNewest(cache.lists);
  for (const [key] of lists.slice(MAX_LIST_ENTRIES)) delete cache.lists[key];
  const catalog = entriesByNewest(cache.catalog);
  for (const [id] of catalog.slice(MAX_CATALOG_ITEMS)) delete cache.catalog[id];

  let serialized = JSON.stringify(cache);
  while (serialized.length > MAX_CACHE_CHARS) {
    const oldestList = entriesByNewest(cache.lists).at(-1);
    if (oldestList) {
      delete cache.lists[oldestList[0]];
    } else {
      const oldestItem = entriesByNewest(cache.catalog).at(-1);
      if (!oldestItem) break;
      delete cache.catalog[oldestItem[0]];
    }
    serialized = JSON.stringify(cache);
  }
  return serialized;
}

function writeCache(cache, { storage = getDefaultStorage(), now = Date.now() } = {}) {
  if (!storage) return false;
  cache.version = CACHE_VERSION;
  cache.updatedAt = now;
  let serialized;
  try {
    serialized = pruneCache(cache);
    storage.setItem(CACHE_KEY, serialized);
    return true;
  } catch {
    // QuotaExceededError/SecurityError: try once with a much smaller cache.
    try {
      const lists = entriesByNewest(cache.lists);
      for (const [key] of lists.slice(4)) delete cache.lists[key];
      const catalog = entriesByNewest(cache.catalog);
      for (const [id] of catalog.slice(80)) delete cache.catalog[id];
      storage.setItem(CACHE_KEY, JSON.stringify(cache));
      return true;
    } catch {
      return false;
    }
  }
}

export function paramsKey(params = {}) {
  const entries = Object.entries(params || {})
    .map(([key, value]) => [key, value == null ? '' : String(value)])
    .filter(([, value]) => value !== '')
    .sort(([left], [right]) => left.localeCompare(right));
  return entries.length
    ? entries.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join('&')
    : '__all__';
}

export function cacheHackathonList(params, data, { storage = getDefaultStorage(), now = Date.now() } = {}) {
  if (!isValidListData(data)) return false;
  const cache = readCache(storage);
  const cleaned = {
    items: data.items.filter(isValidHackathon),
    total: Number(data.total),
    page: Number(data.page),
    limit: Number(data.limit),
  };
  for (const item of cleaned.items) cache.catalog[item._id] = { item, savedAt: now };
  cache.lists[paramsKey(params)] = { savedAt: now, data: cleaned };
  return writeCache(cache, { storage, now });
}

export function cacheHackathonDetail(item, { storage = getDefaultStorage(), now = Date.now() } = {}) {
  if (!isValidHackathon(item)) return false;
  const cache = readCache(storage);
  cache.catalog[item._id] = { item, savedAt: now };
  for (const entry of Object.values(cache.lists)) {
    entry.data = {
      ...entry.data,
      items: entry.data.items.map(existing => existing._id === item._id ? item : existing),
    };
  }
  return writeCache(cache, { storage, now });
}

function positiveInteger(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined || value === null || value === '') return fallback;
  const text = String(value);
  if (!/^[1-9]\d*$/.test(text)) return fallback;
  const number = Number(text);
  return Number.isSafeInteger(number) && number <= maximum ? number : fallback;
}

function deriveListFromCatalog(cache, params, now) {
  const catalogItems = Object.values(cache.catalog).map(entry => entry.item).filter(isValidHackathon);
  if (!catalogItems.length) return null;
  const q = String(params?.q ?? '').trim().toLowerCase();
  const topic = String(params?.topic ?? '').trim().toLowerCase();
  const format = String(params?.format ?? '').trim();
  const openOnly = String(params?.openOnly ?? '') === 'true';
  const page = positiveInteger(params?.page, 1);
  const limit = positiveInteger(params?.limit, 12, 50);
  const filtered = catalogItems
    .filter(item => {
      if (item.archived === true) return false;
      if (q && !String(item.title || '').toLowerCase().includes(q)) return false;
      if (topic && !String(item.topic || '').toLowerCase().includes(topic)) return false;
      if (format && item.format !== format) return false;
      if (openOnly) {
        const deadline = Date.parse(item.registrationDeadline);
        if (!Number.isFinite(deadline) || deadline < now) return false;
      }
      return true;
    })
    .sort((left, right) => {
      const leftTime = Date.parse(left.startDate);
      const rightTime = Date.parse(right.startDate);
      const a = Number.isFinite(leftTime) ? leftTime : Number.MAX_SAFE_INTEGER;
      const b = Number.isFinite(rightTime) ? rightTime : Number.MAX_SAFE_INTEGER;
      return a === b ? String(left._id).localeCompare(String(right._id)) : a - b;
    });
  const offset = (page - 1) * limit;
  return {
    data: { items: filtered.slice(offset, offset + limit), total: filtered.length, page, limit },
    savedAt: Math.max(cache.updatedAt, ...Object.values(cache.catalog).map(entry => entry.savedAt)),
  };
}

export function getCachedHackathonList(params, { storage = getDefaultStorage(), now = Date.now() } = {}) {
  if (!storage) return null;
  const cache = readCache(storage);
  const exact = cache.lists[paramsKey(params)];
  if (exact && isValidListData(exact.data)) return { data: exact.data, savedAt: exact.savedAt };
  return deriveListFromCatalog(cache, params || {}, now);
}

export function getCachedHackathon(id, { storage = getDefaultStorage() } = {}) {
  if (!storage || typeof id !== 'string' || !id.trim()) return null;
  const cache = readCache(storage);
  const entry = cache.catalog[id.trim()];
  if (!entry || !isValidHackathon(entry.item)) return null;
  return { item: entry.item, savedAt: entry.savedAt };
}

export function isCacheFallbackError(error) {
  if (!error) return true;
  if (error.code === 'ERR_CANCELED' || error.name === 'CanceledError' || error.name === 'AbortError') return false;
  const status = Number(error.response?.status);
  // Network failures, timeouts and 5xx responses mean the server is unavailable.
  if (!Number.isFinite(status)) return true;
  return status >= 500;
}
