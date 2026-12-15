// Explicit HTTP + real Atlas checks. Only owned fixture IDs in the isolated test DB are removed.
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const path = require('node:path');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const Hackathon = require('../src/models/Hackathon');
const User = require('../src/models/User');
const { demoRecords } = require('./seed-hackathons');
async function run() {
  const dbName = 'hackathonhub_auth_test';
  const ids = []; const userIds = []; let server; let passed = 0; let stage = 'connect-test-database';
  const suffix = randomBytes(8).toString('hex');
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  try {
    console.log('Checking isolated Atlas database connectivity…');
    await mongoose.connect(require('../src/config/env')().mongodbUri, { dbName, serverSelectionTimeoutMS: 5000 });
    assert.equal(mongoose.connection.name, dbName);
    console.log('Connected to isolated test database; checking owned fixtures…');
    stage = 'create-owned-users';
    for (const role of ['admin', 'user']) {
      const _id = new mongoose.Types.ObjectId(); userIds.push(_id);
      await User.create({ _id, name: `Phase 3 ${role}`, email: `phase3-${role}-${suffix}@example.invalid`, passwordHash: 'test-only-no-login', role });
    }
    const [admin, user] = userIds.map(userId => jwt.sign({ userId: userId.toString() }, process.env.JWT_SECRET, { expiresIn: '2h' }));
    server = require('../src/app')({ clientOrigin: 'http://localhost:5173' }).listen(0, '127.0.0.1'); await once(server, 'listening');
    const root = `http://127.0.0.1:${server.address().port}/api`;
    async function request(method, route, body, token, expected) {
      const headers = { 'Content-Type': 'application/json' }; if (token) headers.Authorization = 'Bearer ' + token;
      const response = await fetch(root + route, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      assert.equal(response.status, expected, `${method} ${route}`);
      const result = await response.json(); assert.equal(JSON.stringify(result).includes('passwordHash'), false);
      assert.deepEqual(Object.keys(result), [expected >= 400 ? 'message' : 'data']); passed++; return result.data;
    }
    stage = 'RBAC';
    const base = demoRecords()[5];
    for (const [method, route, body] of [['GET','/admin/hackathons',undefined], ['POST','/hackathons',base], ['PATCH','/hackathons/507f1f77bcf86cd799439011',{title:'Denied'}], ['DELETE','/hackathons/507f1f77bcf86cd799439011',undefined]]) {
      await request(method, route, body, null, 401); await request(method, route, body, user, 403);
    }
    await request('GET','/admin/hackathons',undefined,jwt.sign({userId:userIds[0].toString()},process.env.JWT_SECRET,{expiresIn:-1}),401);
    stage = 'validation-create';
    for (const body of [{...base, archived:true}, {...base, registrationUrl:'javascript:alert(1)'}, {...base,startDate:'bad'}, {...base,endDate:'2020-01-01T00:00:00Z'}, {...base,title:''}, {...base, format:'bad'}]) await request('POST','/hackathons',body,admin,400);
    const fixtures = demoRecords();
    for (const [index, record] of fixtures.entries()) {
      const created = await request('POST','/hackathons',{...record,title:`${suffix} ${index === 0 ? 'literal.*[x]' : record.title}`},admin,201);
      ids.push(created._id); assert.equal(created.archived,false);
    }
    stage = 'list-filter-pagination';
    const query = `q=${suffix}`;
    const all = await request('GET',`/hackathons?${query}`,undefined,null,200);
    assert.equal(all.total,10); assert.equal(all.page,1); assert.equal(all.limit,12);
    const expectedOrder = [...all.items].sort((a,b) => Date.parse(a.startDate)-Date.parse(b.startDate) || a._id.localeCompare(b._id));
    assert.deepEqual(all.items.map(x=>x._id),expectedOrder.map(x=>x._id));
    const page = await request('GET',`/hackathons?${query}&page=2&limit=3`,undefined,null,200); assert.equal(page.items.length,3); assert.equal(page.total,10); assert.equal(page.page,2);
    assert.deepEqual(page.items.map(x=>x._id),all.items.slice(3,6).map(x=>x._id));
    const filtered = await request('GET',`/hackathons?${query}&topic=Web&format=online`,undefined,null,200); assert.equal(filtered.total,4);
    const open = await request('GET',`/hackathons?${query}&openOnly=true`,undefined,null,200); assert.equal(open.total,7);
    const literal = await request('GET',`/hackathons?q=${encodeURIComponent(suffix+' literal.*[x]')}`,undefined,null,200); assert.equal(literal.total,1);
    const empty = await request('GET',`/hackathons?q=absent-${suffix}`,undefined,null,200); assert.equal(empty.total,0);
    for (const query of ['page=0','limit=51','openOnly=1','format=bad','q=a&q=b','topic[$ne]=x','page=1.5']) await request('GET',`/hackathons?${query}`,undefined,null,400);
    stage = 'detail-patch-archive';
    const id = ids[5]; const detail = await request('GET',`/hackathons/${id}`,undefined,null,200); assert.equal(detail._id,id);
    await request('GET','/hackathons/bad',undefined,null,400);
    await request('GET','/hackathons/507f1f77bcf86cd799439011',undefined,null,404);
    await request('PATCH',`/hackathons/${id}`,{startDate:'2020-01-01T00:00:00Z'},admin,400);
    await request('PATCH',`/hackathons/${id}`,{archived:false},admin,400);
    await request('PATCH',`/hackathons/${id}`,{},admin,400);
    await request('PATCH',`/hackathons/${id}`,{title:`${suffix} Updated`,endDate:null,sourceUrl:null},admin,200);
    const stored = await Hackathon.findById(id); assert.equal(stored.title,`${suffix} Updated`); assert.equal(stored.endDate,null); assert.equal(stored.sourceUrl,null);
    assert.equal((await request('GET',`/hackathons/${id}`,undefined,null,200)).title,stored.title);
    await request('DELETE',`/hackathons/${id}`,undefined,admin,200);
    await request('DELETE',`/hackathons/${id}`,undefined,admin,200);
    await request('GET',`/hackathons/${id}`,undefined,null,404);
    await request('PATCH',`/hackathons/${id}`,{title:'Restore'},admin,404);
    assert.equal((await Hackathon.findById(id)).archived,true);
    const publicList = await request('GET',`/hackathons?${query}`,undefined,null,200); assert.equal(publicList.total,9);
    const adminList = await request('GET',`/admin/hackathons?${query}`,undefined,admin,200); assert.equal(adminList.total,10); assert.equal(adminList.items.filter(x=>x.archived).length,1);
    await request('DELETE','/hackathons/507f1f77bcf86cd799439011',undefined,admin,404);
    console.log(`PASS ${passed} Hackathon HTTP/Atlas checks (10 demo fixtures, filtering/pagination/validation/RBAC/persistence/soft archive).`);
  } catch (error) {
    console.error('FAIL Hackathon checks:', stage, error.name, typeof error.code === 'number' ? error.code : '', typeof error.actual === 'number' ? `actual=${error.actual} expected=${error.expected}` : ''); process.exitCode = 1;
  } finally {
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await Hackathon.deleteMany({_id:{$in:ids}}); await User.deleteMany({_id:{$in:userIds}});
      assert.equal(await Hackathon.countDocuments({_id:{$in:ids}}),0); assert.equal(await User.countDocuments({_id:{$in:userIds}}),0);
      console.log('PASS cleanup: no owned fixtures remain; existing records unchanged.');
    }
    await mongoose.disconnect();
  }
}
run();
