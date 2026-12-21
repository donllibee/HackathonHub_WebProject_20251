const test = require('node:test');
const assert = require('node:assert/strict');
const Hackathon = require('../src/models/Hackathon');
const { validateInput, validateDates } = require('../src/utils/validateHackathon');
const {
  SYNC_INTERVAL_MS, parseSubmissionPeriod, mapDevpostHackathon, fetchDevpostHackathons,
  syncDevpostHackathons, startDevpostSyncScheduler,
} = require('../src/services/devpostSync');

function chain(value) {
  return { select() { return this; }, async lean() { return value; } };
}
function jsonResponse(payload, ok = true) {
  return { ok, status: ok ? 200 : 503, async json() { return payload; } };
}
const rawHackathon = (overrides = {}) => ({
  id: 31572,
  title: 'Codegeist 2026: Build with context. Ship with confidence.',
  displayed_location: { icon: 'globe', location: 'Online' },
  open_state: 'open',
  url: 'https://codegeist2026.devpost.com/',
  submission_period_dates: 'Oct 27 - Dec 22, 2026',
  themes: [{ id: 6, name: 'Machine Learning/AI' }, { id: 21, name: 'Enterprise' }],
  prize_amount: '$<span data-currency-value>120,000</span>',
  organization_name: 'Atlassian',
  invite_only: false,
  ...overrides,
});

test('parseSubmissionPeriod supports Devpost ranges, single days and rejects invalid dates', () => {
  let period = parseSubmissionPeriod('Oct 27 - Dec 22, 2026');
  assert.equal(period.start.toISOString(), '2026-10-27T00:00:00.000Z');
  assert.equal(period.end.toISOString(), '2026-12-22T23:59:59.000Z');
  period = parseSubmissionPeriod('Nov 11, 2026 - Jan 11, 2027');
  assert.equal(period.start.toISOString(), '2026-11-11T00:00:00.000Z');
  assert.equal(period.end.toISOString(), '2027-01-11T23:59:59.000Z');
  period = parseSubmissionPeriod('Dec 01 - 31, 2026');
  assert.equal(period.start.toISOString(), '2026-12-01T00:00:00.000Z');
  assert.equal(period.end.toISOString(), '2026-12-31T23:59:59.000Z');
  period = parseSubmissionPeriod('Dec 22, 2026');
  assert.equal(period.start.toISOString(), '2026-12-22T00:00:00.000Z');
  assert.equal(period.end.toISOString(), '2026-12-22T23:59:59.000Z');
  for (const text of [null, undefined, 42, '', 'nonsense', 'Feb 30, 2026', 'Dec 32, 2026', 'Dec 31 - Jan 01, 2026']) {
    assert.equal(parseSubmissionPeriod(text), null, String(text));
  }
});

test('mapDevpostHackathon produces valid Hackathon fields, strips HTML and derives format', () => {
  const mapped = mapDevpostHackathon(rawHackathon());
  assert.equal(mapped.source, 'devpost');
  assert.equal(mapped.sourceId, '31572');
  assert.equal(mapped.fields.title, 'Codegeist 2026: Build with context. Ship with confidence.');
  assert.equal(mapped.fields.organizer, 'Atlassian');
  assert.equal(mapped.fields.topic, 'Machine Learning/AI');
  assert.equal(mapped.fields.location, 'Online');
  assert.equal(mapped.fields.format, 'online');
  assert.equal(mapped.fields.registrationDeadline, '2026-12-22T23:59:59.000Z');
  assert.equal(mapped.fields.startDate, '2026-12-22T23:59:59.000Z');
  assert.equal(mapped.fields.endDate, '2026-12-22T23:59:59.000Z');
  assert.equal(mapped.fields.registrationUrl, 'https://codegeist2026.devpost.com/');
  assert.equal(mapped.fields.sourceUrl, 'https://codegeist2026.devpost.com/');
  assert.equal(mapped.fields.description, 'Giải thưởng: $ 120,000.');
  assert.ok(!mapped.fields.description.includes('<span'));
  for (const repeated of ['Atlassian', 'Oct 27 - Dec 22, 2026', 'Online', 'Machine Learning/AI', 'https://codegeist2026.devpost.com/']) {
    assert.ok(!mapped.fields.description.includes(repeated), repeated);
  }
  assert.equal(mapDevpostHackathon(rawHackathon({ prize_amount: '' })).fields.description, 'Cuộc thi được đồng bộ tự động từ Devpost.');
  for (const key of ['source', 'sourceId']) assert.equal(key in mapped.fields, false);
  const input = validateInput(mapped.fields);
  assert.doesNotThrow(() => validateDates(input));
  assert.deepEqual(input.registrationDeadline, input.startDate);
  assert.deepEqual(input.startDate, input.endDate);

  assert.equal(mapDevpostHackathon(rawHackathon({ displayed_location: { icon: 'map-marker-alt', location: 'Santa Clara Convention Center + Online' } })).fields.format, 'hybrid');
  assert.equal(mapDevpostHackathon(rawHackathon({ displayed_location: { icon: 'map-marker-alt', location: 'San Francisco, California, USA' } })).fields.format, 'offline');
  const long = mapDevpostHackathon(rawHackathon({ title: 'A'.repeat(250), organization_name: 'B'.repeat(250), themes: [{ name: 'C'.repeat(150) }], displayed_location: { icon: 'globe', location: 'D'.repeat(250) } }));
  assert.equal(long.fields.title.length, 200);
  assert.equal(long.fields.organizer.length, 200);
  assert.equal(long.fields.topic.length, 100);
  assert.equal(long.fields.location.length, 200);
  for (const bad of [
    rawHackathon({ invite_only: true }),
    rawHackathon({ id: null }),
    rawHackathon({ title: ' ' }),
    rawHackathon({ url: 'javascript:alert(1)' }),
    rawHackathon({ url: 'https://' + 'a'.repeat(2050) + '.test/' }),
    rawHackathon({ submission_period_dates: 'not a date' }),
  ]) assert.equal(mapDevpostHackathon(bad), null);
});

test('fetchDevpostHackathons paginates open+upcoming with a page cap and rejects bad responses', async () => {
  const calls = [];
  const pages = [
    { hackathons: [{ id: 1 }, { id: 2 }], meta: { total_count: 3, per_page: 2 } },
    { hackathons: [{ id: 3 }], meta: { total_count: 3, per_page: 2 } },
  ];
  const fetchImpl = async (url, options) => { calls.push({ url, options }); return jsonResponse(pages[calls.length - 1]); };
  const items = await fetchDevpostHackathons({ fetchImpl, pageSize: 2 });
  assert.deepEqual(items.map(item => item.id), [1, 2, 3]);
  assert.equal(calls.length, 2);
  assert.ok(calls[0].url.startsWith('https://devpost.com/api/hackathons?'));
  for (const query of ['status[]=open', 'status[]=upcoming', 'per_page=2', 'page=1']) assert.ok(calls[0].url.includes(query));
  assert.ok(calls[1].url.includes('page=2'));
  assert.equal(calls[0].options.headers.Accept, 'application/json');
  assert.ok(calls[0].options.signal instanceof AbortSignal);

  let capped = 0;
  await fetchDevpostHackathons({
    fetchImpl: async () => { capped++; return jsonResponse({ hackathons: [{ id: capped }], meta: { total_count: 100, per_page: 1 } }); },
    pageSize: 1, maxPages: 2,
  });
  assert.equal(capped, 2);

  await assert.rejects(fetchDevpostHackathons({ fetchImpl: async () => jsonResponse({}, false) }), /Devpost request failed/);
  await assert.rejects(fetchDevpostHackathons({ fetchImpl: async () => jsonResponse({ hackathons: 'bad' }) }), /Invalid Devpost response/);
  await assert.rejects(fetchDevpostHackathons({ fetchImpl: async () => ({ ok: true, async json() { throw new Error('bad json'); } }) }), /Invalid Devpost response/);
});

test('syncDevpostHackathons creates, updates by sourceId/sourceUrl, preserves archive state and counts outcomes', async () => {
  const created = []; const updated = []; const filters = [];
  const existingByUrl = new Map([['https://existing.devpost.com/', { _id: 'existing-id' }]]);
  const model = {
    findOne(filter) {
      filters.push(filter);
      const sourceUrl = filter.$or?.[1]?.sourceUrl;
      return chain(existingByUrl.get(sourceUrl));
    },
    async create(doc) {
      if (doc.sourceId === '4') throw new Error('database write failed');
      created.push(doc);
      return doc;
    },
    async updateOne(filter, update, options) {
      updated.push({ filter, update, options });
      return { matchedCount: 1, modifiedCount: 1 };
    },
  };
  const fetchImpl = async () => jsonResponse({
    hackathons: [
      rawHackathon({ id: 1, url: 'https://new.devpost.com/' }),
      rawHackathon({ id: 2, url: 'https://existing.devpost.com/', title: 'Existing title' }),
      rawHackathon({ id: 3, url: 'https://invite.devpost.com/', invite_only: true }),
      rawHackathon({ id: 1, url: 'https://dup.devpost.com/' }),
      rawHackathon({ id: 4, url: 'https://fail.devpost.com/' }),
    ],
    meta: { total_count: 5, per_page: 5 },
  });
  const summary = await syncDevpostHackathons({ HackathonModel: model, fetchImpl });
  assert.deepEqual(summary, { source: 'devpost', fetched: 5, created: 1, updated: 1, skipped: 2, failed: 1 });
  assert.equal(created.length, 1);
  assert.equal(created[0].source, 'devpost');
  assert.equal(created[0].sourceId, '1');
  assert.equal(created[0].archived, undefined);
  assert.equal(updated.length, 1);
  assert.deepEqual(updated[0].filter, { _id: 'existing-id' });
  assert.equal(updated[0].update.$set.source, 'devpost');
  assert.equal(updated[0].update.$set.sourceId, '2');
  assert.equal(updated[0].update.$set.archived, undefined);
  assert.equal(updated[0].options.runValidators, true);
  assert.deepEqual(filters[0], { $or: [{ source: 'devpost', sourceId: '1' }, { sourceUrl: 'https://new.devpost.com/' }] });
  assert.deepEqual(filters[1], { $or: [{ source: 'devpost', sourceId: '2' }, { sourceUrl: 'https://existing.devpost.com/' }] });
});

test('syncDevpostHackathons retries duplicate-key races and keeps old data on fetch failure', async () => {
  let updates = 0;
  const model = {
    findOne() { return chain(null); },
    async create() { const error = new Error('duplicate'); error.code = 11000; throw error; },
    async updateOne(filter, update, options) {
      assert.deepEqual(filter, { source: 'devpost', sourceId: '31572' });
      assert.equal(update.$set.sourceId, '31572');
      assert.equal(options.runValidators, true);
      updates++;
      return { matchedCount: 1 };
    },
  };
  const summary = await syncDevpostHackathons({
    HackathonModel: model,
    fetchImpl: async () => jsonResponse({ hackathons: [rawHackathon()], meta: { total_count: 1, per_page: 1 } }),
  });
  assert.deepEqual(summary, { source: 'devpost', fetched: 1, created: 0, updated: 1, skipped: 0, failed: 0 });
  assert.equal(updates, 1);

  const untouched = { findOne() { assert.fail('model read after failed fetch'); }, create() { assert.fail('model write after failed fetch'); }, updateOne() { assert.fail('model write after failed fetch'); } };
  await assert.rejects(syncDevpostHackathons({
    HackathonModel: untouched,
    fetchImpl: async () => jsonResponse({}, false),
  }), /Devpost request failed/);
});

test('Hackathon schema exposes system-managed source fields with a unique sparse index; API input still rejects them', async () => {
  assert.equal(Hackathon.schema.path('source').options.maxlength, 50);
  assert.equal(Hackathon.schema.path('sourceId').options.maxlength, 100);
  const indexes = Hackathon.schema.indexes();
  assert.ok(indexes.some(([keys, options]) => keys.source === 1 && keys.sourceId === 1 && options.unique === true && options.sparse === true));
  const fixture = {
    title: 'AI', organizer: 'Org', topic: 'AI', location: 'Online', description: 'Desc', format: 'online',
    registrationDeadline: '2030-01-01T00:00:00Z', startDate: '2030-01-02T00:00:00Z', registrationUrl: 'https://example.test',
  };
  for (const extra of [{ source: 'devpost' }, { sourceId: '1' }]) assert.throws(() => validateInput({ ...fixture, ...extra }));
  await new Hackathon({ ...validateInput(fixture), source: 'devpost', sourceId: '1' }).validate();
});

test('startDevpostSyncScheduler runs on interval with concurrency guard, logs summaries and stops cleanly', async () => {
  assert.equal(SYNC_INTERVAL_MS, 12 * 60 * 60 * 1000);
  const logs = { info: [], warn: [] };
  const logger = { info: message => logs.info.push(message), warn: message => logs.warn.push(message) };
  let calls = 0;
  let release; const gate = new Promise(resolve => { release = resolve; });
  const scheduler = startDevpostSyncScheduler({
    initial: false, intervalMs: 20, logger,
    run: async () => { calls++; if (calls === 1) await gate; return { fetched: 2, created: 1, updated: 1, skipped: 0, failed: 0 }; },
  });
  const deadline = Date.now() + 500;
  while (calls < 1 && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(calls, 1);
  assert.equal(await scheduler.execute('manual'), null); // in-flight run blocks overlap
  release();
  await new Promise(resolve => setTimeout(resolve, 10));
  scheduler.stop();
  const afterStop = calls;
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.ok(afterStop >= 1);
  assert.ok(calls <= afterStop + 1); // at most an interval tick already queued before stop
  assert.ok(logs.info.some(message => message.includes('Devpost sync (startup)') || message.includes('Devpost sync (interval)')));

  const failureLogs = [];
  const failing = startDevpostSyncScheduler({
    initial: false, intervalMs: 10000,
    logger: { info: () => {}, warn: message => failureLogs.push(message) },
    run: async () => { throw new Error('network down'); },
  });
  assert.equal(await failing.execute('manual'), null);
  assert.deepEqual(failureLogs, ['Devpost sync failed; existing Hackathon data kept.']);
  failing.stop();
});
