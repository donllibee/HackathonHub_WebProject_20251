const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateInput, validateDates, parseQuery, limits } = require('../src/utils/validateHackathon');
const { demoRecords } = require('../scripts/seed-hackathons');
const Hackathon = require('../src/models/Hackathon');
const fixture = () => demoRecords(new Date('2026-12-15T00:00:00Z'))[5];
test('Hackathon required fields, whitelist, limits and optional null', () => {
  const input = fixture();
  for (const field of Object.keys(input).filter(field => !['sourceUrl', 'endDate'].includes(field))) {
    const copy = { ...input }; delete copy[field]; assert.throws(() => validateInput(copy));
  }
  for (const input of [null, [], {}, { role: 'admin' }, { archived: false }, { title: 5 }, { title: ' ' }]) assert.throws(() => validateInput(input, true));
  for (const [field, max] of Object.entries(limits)) assert.throws(() => validateInput({ [field]: 'a'.repeat(max + 1) }, true));
  assert.deepEqual(validateInput({ sourceUrl: null, endDate: null }, true), { sourceUrl: null, endDate: null });
  assert.equal(validateInput({ title: ' A ' }, true).title, 'A');
});
test('Hackathon rejects unsafe URL, enum and impossible dates; validates merged PATCH dates', () => {
  for (const input of [{registrationUrl:'javascript:alert(1)'},{sourceUrl:'ftp://example.org'}, {format:'virtual'}, {startDate:'2026-02-30T00:00:00Z'}, {startDate:'tomorrow'}, {startDate:'2026-12-15T10:00:00'}]) assert.throws(() => validateInput(input, true));
  const input = validateInput(fixture()); validateDates(input);
  assert.throws(() => validateDates({ ...input, startDate: new Date('2020-01-01') }));
  assert.throws(() => validateDates({ ...input, endDate: new Date('2020-01-01') }));
  validateDates({ ...input, startDate: input.registrationDeadline, endDate: null });
});
test('Hackathon query literal regex, exact filters, pagination and open deadline boundary', () => {
  const now = new Date(); const parsed = parseQuery({ q: 'a.*[x]', topic: 'Web', format: 'online', openOnly: 'true', page: '2', limit: '5' }, false, now);
  const regex = new RegExp(parsed.filter.title.$regex, 'i');
  assert.ok(regex.test('A.*[x]')); assert.equal(regex.test('aZZx'), false);
  assert.equal(parsed.filter.registrationDeadline.$gte, now); assert.equal(parsed.page, 2); assert.equal(parsed.limit, 5);
  assert.deepEqual(parseQuery({}).filter, {archived:false}); assert.deepEqual(parseQuery({}, true).filter, {});
  assert.equal(parseQuery({}).page, 1); assert.equal(parseQuery({}).limit, 12);
  for (const query of [{page:'0'}, {limit:'51'}, {page:'1.2'}, {limit:'abc'}, {openOnly:'1'}, {format:'bad'}, {q:{$ne:''}}, {q:['a','b']}, {archived:'true'}, {page:'9007199254740991',limit:'50'}]) assert.throws(() => parseQuery(query));
});
test('Hackathon model dates, required enum and 10 valid demo records including expired', async () => {
  const now = new Date('2026-12-15T00:00:00Z'); const records = demoRecords(now);
  assert.equal(records.length, 10); assert.ok(records.some(item => new Date(item.registrationDeadline) < now));
  assert.ok(records.some(item => new Date(item.registrationDeadline) > now));
  for (const record of records) { const doc = new Hackathon(validateInput(record)); await doc.validate(); assert.equal(doc.archived, false); }
  const doc = new Hackathon(fixture()); doc.endDate = new Date('2020-01-01'); await assert.rejects(doc.validate());
});
