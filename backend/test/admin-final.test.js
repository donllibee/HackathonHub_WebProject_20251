const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const User = require('../src/models/User');
const Hackathon = require('../src/models/Hackathon');
const { parseQuery } = require('../src/utils/validateHackathon');

test('Final HTTP RBAC, user DTO/query validation, archive/edit/restore (mock storage; no DB)', async () => {
  process.env.JWT_SECRET = 'admin-final-local-only-secret-at-least-32-bytes';
  const admin = { _id: '507f1f77bcf86cd799439011', name: 'Admin', role: 'admin', authVersion: 0 };
  const member = { ...admin, _id: '507f1f77bcf86cd799439012', role: 'user' };
  const id = '507f1f77bcf86cd799439021';
  const originals = [User.findById, User.find, User.countDocuments, Hackathon.findByIdAndUpdate, Hackathon.findById, Hackathon.create];
  let server; let reads = 0; let filter; let record = { _id: id, archived: true, startDate: new Date('2027-01-02'), registrationDeadline: new Date('2027-01-01'), toObject() { return { ...this }; }, async save() { return this; } };
  const token = user => jwt.sign({ userId: user._id, authVersion: 0 }, process.env.JWT_SECRET, { expiresIn: '5m' });
  try {
    User.findById = async value => value === admin._id ? admin : member;
    User.find = value => { reads++; filter = value; return { select(projection) { assert.equal(projection, '_id name email role createdAt'); return this; }, sort(order) { assert.deepEqual(order, { createdAt: -1, _id: -1 }); return this; }, skip() { return this; }, limit() { return this; }, async lean() { return [{ ...admin, email: 'admin@example.test', createdAt: new Date(), passwordHash: 'must-not-leak', profile: { bio: 'private' } }]; } }; };
    User.countDocuments = async () => 1;
    Hackathon.findByIdAndUpdate = async (value, update) => { assert.deepEqual(Object.keys(update.$set), ['archived']); if (value !== id) return null; record.archived = update.$set.archived; return record; };
    Hackathon.findById = async value => value === id ? record : null;
    Hackathon.create = async body => body;
    const app = require('../src/app')({ clientOrigin: 'http://client.test', authSecurityConfig: { trustProxy: false }, recoveryConfig: {}, emailChangeConfig: null });
    server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function request(path, bearer, method = 'GET', body) {
      const res = await fetch(base + path, { method, headers: { ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
      return { status: res.status, data: await res.json(), cache: res.headers.get('cache-control') };
    }
    const routes = [['/admin/users','GET'],['/admin/statistics','GET'],['/hackathons','POST'],[`/hackathons/${id}`,'PATCH'],[`/hackathons/${id}`,'DELETE'],[`/hackathons/${id}/restore`,'POST']];
    for (const [path, method] of routes) {
      assert.equal((await request(path, null, method)).status, 401);
      assert.equal((await request(path, token(member), method)).status, 403);
      assert.equal((await request(path, 'invalid', method)).status, 401);
      const expired = jwt.sign({ userId: admin._id, authVersion: 0 }, process.env.JWT_SECRET, { expiresIn: -1 });
      assert.equal((await request(path, expired, method)).status, 401);
    }
    assert.equal(reads, 0);
    const result = await request('/admin/users?q=.%2A&role=admin', token(admin));
    assert.equal(result.status, 200); assert.equal(result.cache, 'no-store');
    assert.deepEqual(Object.keys(result.data.data.items[0]).sort(), ['_id','name','email','role','createdAt'].sort());
    assert.equal(new RegExp(filter.$or[0].name.$regex, 'i').test('anything'), false);
    for (const query of ['page=0','limit=51','role=leader','q='+ 'x'.repeat(101),'q[$ne]=x','q=a&q=b','unexpected=1']) assert.equal((await request('/admin/users?'+query, token(admin))).status, 400);
    assert.equal((await request('/admin/users?q=%20', token(admin))).status, 200);
    assert.equal((await request(`/hackathons/${id}`, token(admin), 'PATCH', { title: 'Edited archived' })).status, 200);
    assert.equal(record.archived, true);
    assert.equal((await request(`/hackathons/${id}`, token(admin), 'PATCH', { archived: false })).status, 400);
    assert.equal((await request(`/hackathons/${id}`, token(admin), 'DELETE')).status, 200);
    assert.equal(record.archived, true);
    const date = +record.startDate;
    for (let i=0;i<2;i++) assert.deepEqual((await request(`/hackathons/${id}/restore`, token(admin), 'POST')).data, { data: null });
    assert.equal(record.archived, false); assert.equal(+record.startDate, date);
    assert.equal((await request('/hackathons/bad/restore', token(admin), 'POST')).status, 400);
    assert.equal((await request('/hackathons/507f1f77bcf86cd799439099/restore', token(admin), 'POST')).status, 404);
    assert.equal((await request(`/hackathons/${id}/restore?x=1`, token(admin), 'POST')).status, 400);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    [User.findById, User.find, User.countDocuments, Hackathon.findByIdAndUpdate, Hackathon.findById, Hackathon.create] = originals;
  }
});

test('Final literal title/topic contains, empty query, archive scope and pagination validation', () => {
  for (const [keyword, value] of [['tech','FinTech'],['fin','FinTech'],['velop','Web Development'],['VIET','Vietnam'],['ương','Nguyễn Hoàng Dương']]) {
    const parsed = parseQuery({ q: ' '+keyword+' ', topic: keyword, archived: 'true', limit: '1', page: '2' }, true);
    for (const key of ['title','topic']) assert.ok(new RegExp(parsed.filter[key].$regex, 'i').test(value));
    assert.equal(parsed.filter.archived, true);
  }
  assert.deepEqual(parseQuery({q:' ',topic:''}).filter, {archived:false});
  assert.throws(() => parseQuery({archived:'maybe'},true));
  assert.throws(() => parseQuery({topic:{$ne:''}}));
});
