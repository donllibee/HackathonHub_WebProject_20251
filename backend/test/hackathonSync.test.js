const test = require('node:test');
const assert = require('node:assert/strict');
const { syncSource, syncAllSources, startHackathonSyncScheduler } = require('../src/services/sourceSync');
const { SYNC_INTERVAL_MS } = require('../src/services/hackathonSync');

function response(body, ok = true) {
  return {
    ok, status: ok ? 200 : 503,
    async text() { return typeof body === 'string' ? body : JSON.stringify(body); },
    async json() { return typeof body === 'string' ? JSON.parse(body) : body; },
  };
}

function makeModel({ existing = [], createImpl } = {}) {
  const calls = { findOne: [], create: [], updateOne: [] };
  return {
    calls,
    find() { return { select() { return this; }, async lean() { return existing.slice(); } }; },
    findOne(filter) {
      calls.findOne.push(filter);
      const sourceId = filter.$or?.[0]?.sourceId;
      const source = filter.$or?.[0]?.source;
      const sourceUrl = filter.$or?.[1]?.sourceUrl;
      const row = existing.find(item => (item.source === source && item.sourceId === sourceId) || (item.source === source && item.sourceUrl === sourceUrl));
      return { select() { return this; }, async lean() { return row || null; } };
    },
    async create(doc) {
      calls.create.push(doc);
      if (createImpl) return createImpl(doc);
      return { _id: `created-${calls.create.length}`, ...doc };
    },
    async updateOne(filter, update, options) {
      calls.updateOne.push({ filter, update, options });
      return { matchedCount: 1, modifiedCount: 1 };
    },
  };
}

const futureFields = (overrides = {}) => ({
  title: 'Future Hackathon', organizer: 'Org', topic: 'AI', location: 'Online', description: 'Desc',
  format: 'online', registrationDeadline: '2030-01-01T00:00:00.000Z', startDate: '2030-01-02T00:00:00.000Z',
  endDate: '2030-01-03T00:00:00.000Z', registrationUrl: 'https://example.test/reg', sourceUrl: 'https://example.test/event',
  ...overrides,
});
const mapped = (sourceId, overrides = {}) => ({ source: 'testsource', sourceId, fields: futureFields(overrides) });

test('syncSource creates, updates, dedupes cross-source rows, preserves archive state and counts outcomes', async () => {
  const existing = [
    { _id: 'existing-url', source: 'testsource', sourceId: 'old', sourceUrl: 'https://example.test/existing', title: 'Existing', startDate: new Date('2030-01-10T00:00:00Z'), endDate: new Date('2030-01-11T00:00:00Z') },
    { _id: 'other-source', source: 'other', sourceId: 'x', sourceUrl: 'https://other.test/event', title: 'Overlap Event', startDate: new Date('2030-02-01T00:00:00Z'), endDate: new Date('2030-02-02T00:00:00Z') },
  ];
  let created = 0;
  const model = makeModel({
    existing,
    createImpl(doc) {
      created++;
      if (doc.sourceId === '6') throw new Error('database write failed');
      if (doc.sourceId === '7') { const error = new Error('duplicate'); error.code = 11000; throw error; }
      return { _id: `created-${created}`, ...doc };
    },
  });
  const adapter = {
    name: 'testsource',
    async fetchCandidates() {
      return {
        fetched: 7, skipped: 0,
        items: [
          mapped('1', { title: 'New One', sourceUrl: 'https://example.test/one', registrationUrl: 'https://example.test/one' }),
          mapped('2', { title: 'Existing title', sourceUrl: 'https://example.test/existing' }),
          mapped('1', { title: 'Duplicate In Batch', sourceUrl: 'https://example.test/dup', registrationUrl: 'https://example.test/dup' }),
          mapped('4', { title: ' ' }),
          mapped('5', { title: 'Overlap Event', sourceUrl: 'https://new.test/overlap', registrationUrl: 'https://new.test/overlap', registrationDeadline: '2030-01-31T00:00:00.000Z', startDate: '2030-01-31T00:00:00.000Z', endDate: '2030-02-02T00:00:00.000Z' }),
          mapped('6', { title: 'Write Fail', sourceUrl: 'https://example.test/six', registrationUrl: 'https://example.test/six' }),
          mapped('7', { title: 'Duplicate Race', sourceUrl: 'https://example.test/seven', registrationUrl: 'https://example.test/seven' }),
        ],
      };
    },
  };
  const summary = await syncSource(adapter, { HackathonModel: model, now: new Date('2029-01-01T00:00:00Z') });
  assert.deepEqual(summary, { source: 'testsource', fetched: 7, created: 1, updated: 2, skipped: 2, failed: 2 });
  assert.equal(model.calls.create.length, 3);
  assert.equal(model.calls.create[0].source, 'testsource');
  assert.equal(model.calls.create[0].sourceId, '1');
  assert.equal(model.calls.create[0].archived, undefined);
  assert.equal(model.calls.updateOne.length, 2);
  assert.deepEqual(model.calls.updateOne[0].filter, { _id: 'existing-url' });
  assert.equal(model.calls.updateOne[0].update.$set.archived, undefined);
  assert.equal(model.calls.updateOne[0].options.runValidators, true);
  assert.deepEqual(model.calls.updateOne[1].filter, { source: 'testsource', sourceId: '7' });
  assert.deepEqual(model.calls.findOne[0], { $or: [{ source: 'testsource', sourceId: '1' }, { source: 'testsource', sourceUrl: 'https://example.test/one' }] });
});

test('syncSource keeps database untouched when an adapter fetch fails', async () => {
  const untouched = {
    find() { assert.fail('read after failed fetch'); },
    findOne() { assert.fail('model read after failed fetch'); },
    create() { assert.fail('model write after failed fetch'); },
    updateOne() { assert.fail('model write after failed fetch'); },
  };
  await assert.rejects(syncSource({
    name: 'testsource', async fetchCandidates() { throw new Error('network down'); },
  }, { HackathonModel: untouched }), /network down/);
});

test('syncAllSources isolates source failures and continues with remaining adapters', async () => {
  const model = makeModel();
  const logs = [];
  const result = await syncAllSources({
    HackathonModel: model,
    logger: { warn: message => logs.push(message) },
    sources: [
      { name: 'bad', async fetchCandidates() { throw new Error('offline'); } },
      { name: 'good', async fetchCandidates() { return { fetched: 1, items: [mapped('1')], skipped: 0 }; } },
    ],
  });
  assert.equal(result.sources[0].error, true);
  assert.equal(result.sources[1].created, 1);
  assert.equal(result.totals.created, 1);
  assert.equal(result.totals.sourcesFailed, 1);
  assert.deepEqual(logs, ['bad sync failed; existing Hackathon data kept.']);
});

test('startHackathonSyncScheduler guards overlap, logs summaries and stops cleanly', async () => {
  assert.equal(SYNC_INTERVAL_MS, 12 * 60 * 60 * 1000);
  const info = []; const warn = [];
  let calls = 0; let release; const gate = new Promise(resolve => { release = resolve; });
  const scheduler = startHackathonSyncScheduler({
    initial: false, intervalMs: 20, logger: { info: message => info.push(message), warn: message => warn.push(message) },
    run: async () => { calls++; if (calls === 1) await gate; return { totals: { fetched: 2, created: 1, updated: 1, skipped: 0, failed: 0, sourcesFailed: 1 } }; },
  });
  const deadline = Date.now() + 500;
  while (calls < 1 && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(calls, 1);
  assert.equal(await scheduler.execute('manual'), null);
  release();
  await new Promise(resolve => setTimeout(resolve, 10));
  scheduler.stop();
  const after = calls;
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.ok(calls <= after + 1);
  assert.ok(info.some(message => message.includes('Hackathon sync (startup)') || message.includes('Hackathon sync (interval)')));
  assert.ok(info.some(message => message.includes('1 source(s) unavailable')));
  const failing = startHackathonSyncScheduler({
    initial: false, intervalMs: 10000, logger: { info: () => {}, warn: message => warn.push(message) },
    run: async () => { throw new Error('network down'); },
  });
  assert.equal(await failing.execute('manual'), null);
  assert.ok(warn.includes('Hackathon sync failed; existing Hackathon data kept.'));
  failing.stop();
});

test('MLH adapter reads Inertia upcoming events and maps fields', async () => {
  const mlh = require('../src/services/sources/mlh');
  const data = { props: { upcomingEvents: [
    { id: 'evt-1', name: 'Br&eacute;beufHx', startsAt: '2027-01-08T21:30:00Z', endsAt: '2027-01-09T23:30:00Z', location: 'Montreal, Quebec', formatType: 'physical', url: '/events/brebeufhx/prizes', websiteUrl: 'https://brebeuf.example', organizationName: null, status: 'pending', customFields: { hackathon_focus: ['Beginner'] } },
    { id: 'past', name: 'Past Event', startsAt: '2026-01-01T00:00:00Z', endsAt: '2026-01-02T00:00:00Z', location: 'Online', formatType: 'virtual', url: '/events/past' },
  ] } };
  const html = `<html><script data-page="app" type="application/json">${JSON.stringify(data)}</script></html>`;
  const result = await mlh.fetchCandidates({ fetchImpl: async () => response(html), now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(result.fetched, 2);
  assert.equal(result.items.length, 1);
  const mappedItem = result.items[0];
  assert.equal(mappedItem.source, 'mlh');
  assert.equal(mappedItem.sourceId, 'evt-1');
  assert.equal(mappedItem.fields.title, 'Br&eacute;beufHx');
  assert.equal(mappedItem.fields.format, 'offline');
  assert.equal(mappedItem.fields.location, 'Montreal, Quebec');
  assert.equal(mappedItem.fields.topic, 'Beginner');
  assert.equal(mappedItem.fields.registrationUrl, 'https://www.mlh.com/events/brebeufhx/prizes');
});

test('Devfolio adapter combines open and upcoming lists and dedupes by uuid', async () => {
  const devfolio = require('../src/services/sources/devfolio');
  const event = { uuid: 'u1', slug: 'eth-chiangmai', name: 'ETHChiangmai', starts_at: '2026-12-26T01:00:00+00:00', ends_at: '2026-12-27T01:00:00+00:00', is_online: false, themes: [{ theme: { name: 'AI' } }], settings: { reg_ends_at: '2026-12-23T16:59:00+00:00', external_apply_url: null } };
  const data = { props: { pageProps: { dehydratedState: { queries: [{ state: { data: { open_hackathons: [event], upcoming_hackathons: [event, { ...event, uuid: 'u2', slug: 'virtual-hack', is_online: true, name: 'Virtual Hack' }] } } }] } } } };
  const html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script>`;
  const result = await devfolio.fetchCandidates({ fetchImpl: async () => response(html), now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(result.fetched, 2);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].fields.topic, 'AI');
  assert.equal(result.items[0].fields.format, 'offline');
  assert.equal(result.items[0].fields.registrationDeadline, '2026-12-23T16:59:00.000Z');
  assert.equal(result.items[1].fields.format, 'online');
  assert.equal(result.items[1].fields.location, 'Online');
  assert.equal(result.items[0].fields.sourceUrl, 'https://devfolio.co/hackathons/eth-chiangmai');
});

test('Hack Club adapter filters ended events and maps virtual/hybrid/offline formats', async () => {
  const hackclub = require('../src/services/sources/hackclub');
  const events = [
    { id: 'a', name: 'Online Future', website: 'https://a.test', start: '2026-12-14T05:00:00.000Z', end: '2027-01-17T22:00:00.000Z', virtual: true, hybrid: false },
    { id: 'b', name: 'Hybrid Future', website: 'https://b.test', start: '2027-01-01T00:00:00.000Z', end: '2027-01-02T00:00:00.000Z', virtual: false, hybrid: true, city: 'Toronto', state: 'Ontario', country: 'Canada' },
    { id: 'old', name: 'Old', website: 'https://old.test', start: '2025-10-01T00:00:00.000Z', end: '2025-10-02T00:00:00.000Z', virtual: false, hybrid: false },
  ];
  const html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { events } } })}</script>`;
  const result = await hackclub.fetchCandidates({ fetchImpl: async () => response(html), now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(result.fetched, 3);
  assert.deepEqual(result.items.map(item => item.fields.format), ['online', 'hybrid']);
  assert.equal(result.items[1].fields.location, 'Toronto, Ontario, Canada + Online');
  assert.equal(result.items[0].fields.registrationDeadline, result.items[0].fields.startDate);
});

test('Unstop adapter handles numeric regn_open, pagination cap and maps deadline/format', async () => {
  const unstop = require('../src/services/sources/unstop');
  const item = { id: 123, title: 'Unstop Hack', regn_open: 1, visibility: 'public', status: 'LIVE', region: 'offline', end_date: '2027-01-11T21:00:00+05:30', seo_url: 'https://unstop.com/hackathons/test-123', organisation: { name: 'Host Org' }, regnRequirements: { start_regn_dt: '2026-12-20T00:00:00+05:30', end_regn_dt: '2027-01-03T23:59:00+05:30' }, address_with_country_logo: { address: 'Campus', city: 'Pune', state: 'MH', country: { name: 'India' } } };
  const closed = { ...item, id: 124, regn_open: 0 };
  const past = { ...item, id: 125, regnRequirements: { ...item.regnRequirements, end_regn_dt: '2026-01-01T00:00:00+05:30' }, end_date: '2026-01-02T00:00:00+05:30' };
  let calls = 0;
  const fetchImpl = async () => { calls++; return response({ data: { data: [item, closed, past], last_page: 9, per_page: 4 } }); };
  const result = await unstop.fetchCandidates({ fetchImpl, now: new Date('2026-12-21T00:00:00Z'), maxPages: 2, pageSize: 4 });
  assert.equal(calls, 1);
  assert.equal(result.fetched, 3);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].sourceId, '123');
  assert.equal(result.items[0].fields.format, 'offline');
  assert.equal(result.items[0].fields.location, 'Campus, Pune, MH, India');
  assert.equal(result.items[0].fields.registrationDeadline, '2027-01-03T18:29:00.000Z');
  assert.equal(result.items[0].fields.endDate, '2027-01-11T15:30:00.000Z');
});

test('DoraHacks adapter reads RSS feed, fetches detail JSON-LD and skips grants', async () => {
  const dora = require('../src/services/sources/dorahacks');
  const feed = `<?xml version="1.0"?><rss><channel>
    <item><title><![CDATA[VisionPsy Hackathon]]></title><link>https://dorahacks.io/hackathon/2527</link><dh:tag>AI</dh:tag><dh:organizer>Tether</dh:organizer></item>
    <item><title><![CDATA[Arc Microgrants: Built with Arc Studio]]></title><link>https://dorahacks.io/hackathon/2600</link></item>
    <item><title><![CDATA[Old Hack]]></title><link>https://dorahacks.io/hackathon/1</link></item>
  </channel></rss>`;
  const detailFor = (name, start, end, mode = 'OnlineEventAttendanceMode') => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Event', name, startDate: start, endDate: end, url: 'https://dorahacks.io/hackathon/visionpsy', eventAttendanceMode: `https://schema.org/${mode}`, organizer: { '@type': 'Organization', name: 'Tether' } })}</script>`;
  const fetchImpl = async url => {
    if (url.includes('feed.xml')) return response(feed);
    if (url.endsWith('/2527')) return response(detailFor('VisionPsy Hackathon', '2026-12-18T09:53:00.000Z', '2027-01-17T16:00:00.000Z'));
    if (url.endsWith('/1')) return response(detailFor('Old Hack', '2025-01-01T00:00:00.000Z', '2025-01-02T00:00:00.000Z', 'OfflineEventAttendanceMode'));
    throw new Error('unexpected detail fetch');
  };
  const result = await dora.fetchCandidates({ fetchImpl, now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(result.fetched, 3);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].sourceId, '2527');
  assert.equal(result.items[0].fields.topic, 'AI');
  assert.equal(result.items[0].fields.organizer, 'Tether');
  assert.equal(result.items[0].fields.format, 'online');
});

test('ETHGlobal adapter extracts flight events and keeps only hackathons', async () => {
  const eth = require('../src/services/sources/ethglobal');
  const flight = JSON.stringify({ events: [
    { id: 770, name: 'ETHGlobal Lisbon 2027', slug: 'lisbon2027', type: 'hackathon', medium: 'physical', startTime: '2027-10-14T10:24:00.000Z', endTime: '2027-10-16T10:24:00.000Z', signupDeadline: '2027-10-11T22:59:00.000Z', city: { name: 'Lisbon', country: { name: 'Portugal' } } },
    { id: 776, name: 'Pragma Lisbon 2027', slug: 'pragma-lisbon2027', type: 'summit', medium: 'physical', startTime: '2027-10-15T00:00:00.000Z', endTime: '2027-10-15T00:00:00.000Z' },
  ] });
  const html = `<html><script>self.__next_f.push([1,${JSON.stringify(flight)}])</script></html>`;
  const result = await eth.fetchCandidates({ fetchImpl: async () => response(html), now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(result.fetched, 2);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].sourceId, '770');
  assert.equal(result.items[0].fields.location, 'Lisbon, Portugal');
  assert.equal(result.items[0].fields.format, 'offline');
  assert.equal(result.items[0].fields.registrationDeadline, '2027-10-11T22:59:00.000Z');
});

test('TAIKAI adapter only follows active cards and maps detail JSON-LD', async () => {
  const taikai = require('../src/services/sources/taikai');
  const listHtml = `<html><a href="/en/kinetiq/hackathons/ElysiumPrecompilesHackathon/"><div data-ended="false">Registration</div></a><a href="/en/old/hackathons/old-2026/"><div data-ended="true">Finished</div></a></html>`;
  const detailHtml = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Event', name: 'Elysium Precompiles Hackathon', startDate: '2026-12-15T15:00:00.000Z', endDate: '2027-02-15T05:00:00.000Z', eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode', organizer: { name: 'Kinetiq' }, url: '/kinetiq/hackathons/ElysiumPrecompilesHackathon/overview' })}</script>`;
  const seen = [];
  const fetchImpl = async url => { seen.push(url); return response(url.includes('/en/hackathons') ? listHtml : detailHtml); };
  const result = await taikai.fetchCandidates({ fetchImpl, now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(seen.length, 2);
  assert.ok(seen[1].endsWith('/ElysiumPrecompilesHackathon/overview'));
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].sourceId, 'kinetiq/ElysiumPrecompilesHackathon');
  assert.equal(result.items[0].fields.organizer, 'Kinetiq');
  assert.equal(result.items[0].fields.format, 'online');
});

test('HackQuest adapter extracts embedded data arrays and maps timelines', async () => {
  const hackquest = require('../src/services/sources/hackquest');
  const items = [{ id: 'hq-1', name: 'Arbitrum Buildathon', alias: 'Arbitrum-SP', status: 'publish', currentStatus: ['REGISTER'], ecosystem: [{ type: 'Arbitrum' }], info: { host: 'Arbitrum Foundation', intro: 'Build what is next', mode: 'ONLINE', teachStack: ['Solidity'] }, timeline: { registrationOpen: '2026-11-02T03:01:00.000Z', registrationClose: '2027-03-01T02:59:00.000Z', submissionOpen: '2027-02-08T03:01:00.000Z', submissionClose: '2027-03-01T02:59:00.000Z', rewardTime: '2027-03-08T17:00:00.000Z' } }];
  const flight = `15:{"data":[],"total":0}\n2a:${JSON.stringify({ data: items })}`;
  const html = `<html><script>self.__next_f.push([1,${JSON.stringify(flight)}])</script></html>`;
  const result = await hackquest.fetchCandidates({ fetchImpl: async () => response(html), now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(result.fetched, 1);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].sourceId, 'hq-1');
  assert.equal(result.items[0].fields.topic, 'Solidity');
  assert.equal(result.items[0].fields.description, 'Build what is next');
  assert.equal(result.items[0].fields.registrationDeadline, '2027-03-01T02:59:00.000Z');
  assert.equal(result.items[0].fields.startDate, '2027-03-01T02:59:00.000Z');
});

test('AllHackathons adapter parses static cards with theme/location footer', async () => {
  const all = require('../src/services/sources/allhackathons');
  const html = `<html><body>
    <div class="row align-items-center bg-white mb-4 py-5 px-4"><div class="col-lg-7"><span class="badge bg-success">ONLINE</span><a href="/hackathon/brewing-codes-4-0/" class="h5 text-darkblue d-block mt-3">Brewing Codes 4.0</a><p>March 12, 2028 - March 27, 2028</p><div>Upcoming</div><p class="text-muted">blurb</p></div><div class="col-lg-3"><a href="/hackathon/brewing-codes-4-0/">Read more</a><div><a href="/themes/ai/">ai</a><span> · </span><a href="/themes/web/">web</a><span> · </span>Online</div></div></div>
    <div class="row align-items-center bg-white mb-4 py-5 px-4"><div class="col-lg-7"><span class="badge bg-success">IN-PERSON</span><a href="/hackathon/soliways/" class="h5 text-darkblue d-block mt-3">SOLIWAYS</a><p>April 16, 2027 - April 16, 2027</p><div>Open</div></div><div class="col-lg-3"><a href="/hackathon/soliways/">Read more</a><div>design · Morocco</div></div></div>
  </body></html>`;
  const result = await all.fetchCandidates({ fetchImpl: async () => response(html), now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(result.fetched, 2);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].fields.topic, 'ai');
  assert.equal(result.items[0].fields.location, 'Online');
  assert.equal(result.items[0].fields.registrationUrl, 'https://allhackathons.com/hackathon/brewing-codes-4-0/');
  assert.equal(result.items[1].fields.location, 'Morocco');
  assert.equal(result.items[1].fields.format, 'offline');
});

test('Eventbrite adapter parses JSON-LD ItemList and excludes info sessions/training', async () => {
  const eventbrite = require('../src/services/sources/eventbrite');
  const list = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: [
    { item: { '@type': 'Event', name: 'Speed Demon II: online hackathon', description: 'Free online hackathon', startDate: '2027-01-29', endDate: '2027-02-01', url: 'https://www.eventbrite.com/e/speed-demon-tickets-2006640476683', eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode', location: { '@type': 'VirtualLocation' } } },
    { item: { '@type': 'Event', name: 'iCHORDS 2027 Policy Hackathon Information Session', description: 'hackathon information session', startDate: '2027-01-14', endDate: '2027-01-14', url: 'https://www.eventbrite.com/e/ichords-tickets-2000000000001', eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode', location: { '@type': 'VirtualLocation' } } },
    { item: { '@type': 'Event', name: 'LNMHacks 9.0', description: 'LNMHacks 9.0 is an online event.', startDate: '2027-01-22', endDate: '2027-01-24', url: 'https://www.eventbrite.com/e/lnmhacks-tickets-2000000000002', eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode', location: { '@type': 'VirtualLocation' } } },
  ] };
  const html = `<script type="application/ld+json">${JSON.stringify(list)}</script>`;
  const result = await eventbrite.fetchCandidates({ fetchImpl: async () => response(html), now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(result.fetched, 3);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].sourceId, '2006640476683');
  assert.equal(result.items[0].fields.startDate, '2027-01-29T00:00:00.000Z');
  assert.equal(result.items[0].fields.endDate, '2027-02-01T23:59:59.000Z');
  assert.equal(result.items[1].fields.title, 'LNMHacks 9.0');
});

test('Hack2skill and HackHQ adapters filter to active/upcoming entries', async () => {
  const hack2skill = require('../src/services/sources/hack2skill');
  const h2sPayload = { success: true, data: {
    flagshipEvents: [{ _id: 'h2s1', eventUrl: 'nest3', title: 'NEST 3.0', status: 'APPROVED', registrationStart: '2026-12-15T12:00:00.000Z', registrationEnd: '2027-01-24T18:29:00.000Z', tags: { mode: { value: 'HYBRID' }, region: { value: [] } } }],
    communityEvents: [{ _id: 'old', eventUrl: 'old', title: 'Old', status: 'APPROVED', registrationStart: '2025-01-01T00:00:00.000Z', registrationEnd: '2025-01-02T00:00:00.000Z', tags: { mode: { value: 'VIRTUAL' } } }],
  } };
  const h2s = await hack2skill.fetchCandidates({ fetchImpl: async () => response(h2sPayload), now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(h2s.fetched, 2);
  assert.equal(h2s.items.length, 1);
  assert.equal(h2s.items[0].fields.format, 'hybrid');
  assert.equal(h2s.items[0].fields.registrationUrl, 'https://hack2skill.com/event/nest3/');

  const hackhq = require('../src/services/sources/hackhq');
  const listings = [
    { id: 'hq1', company_name: 'UCSD', title: 'DiamondHacks 2027', url: 'https://diamondhacks.acmucsd.com', locations: ['La Jolla, CA'], format: 'In-Person', prize: '$10,000', state: 'opens_soon', active: true, is_visible: true, startDate: '2027-04-03', endDate: '2027-04-04' },
    { id: 'hq2', company_name: 'Closed', title: 'Closed Hack', url: 'https://closed.test', state: 'closed', active: false, is_visible: true, startDate: '2027-01-01', endDate: '2027-01-02' },
    { id: 'hq3', company_name: 'Ended', title: 'Ended Hack', url: 'https://ended.test', state: 'open', active: true, is_visible: true, startDate: '2025-01-01', endDate: '2025-01-02' },
  ];
  const hq = await hackhq.fetchCandidates({ fetchImpl: async () => response(listings), now: new Date('2026-12-21T00:00:00Z') });
  assert.equal(hq.fetched, 3);
  assert.equal(hq.items.length, 1);
  assert.equal(hq.items[0].fields.title, 'DiamondHacks 2027');
  assert.equal(hq.items[0].fields.description, 'Giải thưởng: $10,000.');
  assert.equal(hq.items[0].fields.endDate, '2027-04-04T23:59:59.000Z');
  assert.equal(hq.items[0].fields.registrationDeadline, '2027-04-03T00:00:00.000Z');
});
