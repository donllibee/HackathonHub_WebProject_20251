const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env'), quiet: true });
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Task = require('../src/models/Task');
const Hackathon = require('../src/models/Hackathon');
const ids = { users: [], teams: [], hacks: [], tasks: [] };
const cases = [];
let server;
const fixed = new Date('2030-01-01T00:00:00Z');
const NativeDate = Date;
async function check(id, expected, action) {
  if (process.env.MYTASKS_CASE_ID && id !== process.env.MYTASKS_CASE_ID) return;
  try { await action(); cases.push({ id, expected, actual: 'Matched assertions', status: 'PASS', evidence: 'REAL HTTP + DATABASE' }); }
  catch (error) { cases.push({ id, expected, actual: error.message.slice(0, 500), status: 'FAIL', evidence: 'REAL HTTP + DATABASE' }); }
}
async function run() {
  let cleanup = 'NOT RUN';
  try {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: 'hackathonhub_mytasks_test', autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 5000 });
    assert.equal(mongoose.connection.name, 'hackathonhub_mytasks_test');
    console.log('Confirmed database: ' + mongoose.connection.name);
    // Empty dedicated DB confirmed separately. Create only the existing model indexes.
    await Promise.all([User.init(), Team.init(), Task.init(), Hackathon.init()]);
    process.env.JWT_SECRET = require('node:crypto').randomBytes(48).toString('hex');
    process.env.AUTH_RATE_KEY_SECRET = require('node:crypto').randomBytes(48).toString('hex');
    process.env.PASSWORD_RECOVERY_ENABLED = 'false';
    process.env.EMAIL_CHANGE_ENABLED = 'false';
    const tag = 'mt-' + new mongoose.Types.ObjectId();
    for (let i = 0; i < 5; i++) {
      const id = new mongoose.Types.ObjectId(); ids.users.push(id);
      await User.create({ _id: id, name: tag, email: `${tag}-${i}@example.invalid`, passwordHash: 'fixture-no-login', role: i === 3 ? 'admin' : 'user', onboardingCompleted: i !== 4 });
    }
    for (let i = 0; i < 3; i++) {
      const id = new mongoose.Types.ObjectId(); ids.hacks.push(id);
      await Hackathon.create({ ...require('./seed-hackathons').demoRecords()[0], _id: id, title: `Event ${i} [literal]`, archived: i === 1 });
      const team = new mongoose.Types.ObjectId(); ids.teams.push(team);
      await Team.create({ _id: team, name: `Team ${i} [literal]`, hackathonId: id, leaderId: ids.users[0], memberIds: i === 2 ? [ids.users[0], ids.users[2]] : [ids.users[0], ids.users[1]] });
    }
    const tokens = ids.users.map(userId => jwt.sign({ userId: String(userId), iat: Math.floor(fixed.getTime()/1000) }, process.env.JWT_SECRET, { expiresIn: '1h' }));
    server = require('../src/app')({ clientOrigin: 'http://localhost:5173' }).listen(0, '127.0.0.1'); await once(server, 'listening');
    const root = `http://127.0.0.1:${server.address().port}/api`;
    async function http(method, path, who = 1, body, status = 200) {
      const response = await fetch(root + path, { method, headers: { 'Content-Type': 'application/json', ...(who === null ? {} : { Authorization: `Bearer ${tokens[who]}` }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      const json = await response.json(); assert.equal(response.status, status, `${method} ${path}: ${JSON.stringify(json)}`);
      assert.ok(!JSON.stringify(json).includes('passwordHash'));
      return { ...json, cache: response.headers.get('cache-control') };
    }
    const route = `/teams/${ids.teams[0]}/tasks`;
    const input = { title: 'Workflow', assigneeId: String(ids.users[1]), dueDate: '2030-01-02T00:00:00Z' };
    if (process.env.MYTASKS_VERIFY_STAGE === 'remaining') {
      await require('./verify-mytasks-remaining')({ http, check, ids, route, input, Task });
    } else {
    let task;
    await check('A01', 'Create todo with empty review metadata', async () => { task = (await http('POST', route, 0, input, 201)).data; ids.tasks.push(task._id); assert.equal(task.status, 'todo'); assert.equal(task.reviewedAt, null); });
    async function persisted() { return Task.findById(task._id).lean(); }
    async function invalid(id, method, path, who, body, status) { await check(id, `${status}, persisted Task unchanged`, async () => { const before = await persisted(); await http(method, path, who, body, status); assert.deepEqual(await persisted(), before); }); }
    await invalid('A02', 'PATCH', route+'/'+task._id+'/status', 1, {status:'done'},409);
    await invalid('A03', 'PATCH', route+'/'+task._id,0,{status:'done'},400);
    await invalid('A04', 'PATCH', route+'/'+task._id+'/status',0,{status:'in_progress'},403);
    await invalid('A05', 'POST', route+'/'+task._id+'/review',1,{decision:'approve',comment:'ok'},403);
    for (const [id, status] of [['A06','in_progress'],['A07','in_review']]) await check(id,status+' persisted',async()=>{await http('PATCH',route+'/'+task._id+'/status',1,{status}); assert.equal((await persisted()).status,status);});
    await invalid('A08','POST',route+'/'+task._id+'/review',0,{decision:'reject',comment:' '},400);
    await check('A09','Reject persists feedback and resubmit preserves previous review',async()=>{await http('POST',route+'/'+task._id+'/review',0,{decision:'reject',comment:'fix'});let t=await persisted();assert.equal(t.status,'in_progress');assert.equal(t.reviewComment,'fix');await http('PATCH',route+'/'+task._id+'/status',1,{status:'in_review'});assert.equal((await persisted()).reviewComment,'fix');});
    await check('A10','Approve, same-assignee and general edit preserve metadata',async()=>{await http('POST',route+'/'+task._id+'/review',0,{decision:'approve',comment:'accepted'});await http('PATCH',route+'/'+task._id,0,{title:'Edited',assigneeId:String(ids.users[1])});assert.equal((await persisted()).reviewComment,'accepted');});
    await invalid('A11','PATCH',route+'/'+task._id,0,{assigneeId:String(ids.users[0])},409);
    await check('A12','Reopen clears metadata and reassign resets todo; leader self-review',async()=>{await http('POST',route+'/'+task._id+'/reopen',0,{});assert.equal((await persisted()).reviewComment,'');await http('PATCH',route+'/'+task._id,0,{assigneeId:String(ids.users[0])});assert.equal((await persisted()).status,'todo');for(const status of ['in_progress','in_review'])await http('PATCH',route+'/'+task._id+'/status',0,{status});await http('POST',route+'/'+task._id+'/review',0,{decision:'approve',comment:'self'});assert.equal((await persisted()).status,'done');});
    for (let i=0;i<65;i++) {const id=new mongoose.Types.ObjectId();ids.tasks.push(id);await Task.collection.insertOne({_id:id,teamId:ids.teams[i%2],assigneeId:ids.users[1],title:`Task ${i} [literal]`,description:'fixture',status:['todo','in_progress','in_review','done'][i%4],dueDate:i===0?null:new Date(fixed.getTime()+(i-10)*3600000),createdAt:fixed,updatedAt:fixed});}
    const hidden=new mongoose.Types.ObjectId();ids.tasks.push(hidden);await Task.collection.insertOne({_id:hidden,teamId:ids.teams[2],assigneeId:ids.users[1],title:'outside',status:'todo',dueDate:fixed});
    await check('B01','Guest401/onboarding403/no-store',async()=>{assert.equal((await http('GET','/my-tasks',null,undefined,401)).cache,'no-store');await http('GET','/my-tasks',4,undefined,403);});
    await check('B02','65 assigned, excludes other assignee/nonmember; admin no bypass',async()=>{const d=(await http('GET','/my-tasks')).data;assert.equal(d.summary.total,65);assert.equal(d.limit,20);assert.equal(d.teams.length,2);assert.equal((await http('GET','/my-tasks',3)).data.summary.total,0);assert.ok(d.items.some(t=>t.team.hackathon.archived));});
    for(const q of ['userId=x','assigneeId=x','status=bad','page=0','limit=51','q='+ 'x'.repeat(201),'q=a&q=b','deadline=none&dueFrom=2030-01-01T00:00:00Z','deadline=due_soon&overdue=false','dueFrom=2030-02-30T00:00:00Z']) await check('B-query-'+q.slice(0,30),'Invalid query400',()=>http('GET','/my-tasks?'+q,1,undefined,400));
    for(const q of ['q=task','q=%20TASK%20','q=team%200','q=event%201','q=%5Bliteral%5D','q=','status=in_review','teamId='+ids.teams[0],'overdue=true','deadline=none','deadline=due_soon','deadline=due_soon&status=done'])await check('C-'+q,'Filtered results, summary invariant',async()=>{const d=(await http('GET','/my-tasks?'+q)).data;assert.equal(d.summary.total,65);if(q.includes('status=done'))assert.equal(d.total,0);else if(q==='overdue=true'||q==='deadline=due_soon'){const now=new Date(d.asOf);const bounds=q==='overdue=true'?{$lt:now}:{$gte:now,$lte:new Date(now.getTime()+72*3600000)};assert.equal(d.total,await Task.countDocuments({assigneeId:ids.users[1],teamId:{$in:ids.teams.slice(0,2)},status:{$ne:'done'},dueDate:{$type:'date',...bounds}}));}else assert.ok(d.total>0);});
    for(const sort of ['priority','due_asc','due_desc','updated_desc'])await check('D-'+sort,'All pages unique/complete, stable tie ordering',async()=>{let all=[];for(let page=1;page<=4;page++){const d=(await http('GET',`/my-tasks?sort=${sort}&page=${page}`)).data;all.push(...d.items);}assert.equal(all.length,65);assert.equal(new Set(all.map(t=>t._id)).size,65);assert.deepEqual((await http('GET',`/my-tasks?sort=${sort}`)).data.items.map(t=>t._id),all.slice(0,20).map(t=>t._id));});
    await check('D-range','Calendar inclusive/exclusive UTC bounds and full pages',async()=>{const from='2029-12-31T14:00:00Z',to='2030-01-01T10:00:00Z';let all=[];for(let page=1;page<=4;page++){const d=(await http('GET',`/my-tasks?dueFrom=${from}&dueTo=${to}&page=${page}`)).data;all.push(...d.items);}const expected=await Task.countDocuments({assigneeId:ids.users[1],teamId:{$in:ids.teams.slice(0,2)},dueDate:{$gte:new Date(from),$lt:new Date(to)}});assert.equal(all.length,expected);});
    // Freeze only Date construction during awaited HTTP requests, restoring before cleanup.
    await check('B-DTO-summary','Exact allowlist, summary counts/rate, max50 and no-match vs empty',async()=>{
      const d=(await http('GET','/my-tasks?limit=50')).data;assert.equal(d.items.length,50);
      const keys=['_id','teamId','assigneeId','title','description','status','dueDate','submittedAt','reviewedAt','lastReviewDecision','reviewComment','createdAt','updatedAt','team'];
      for(const item of d.items){assert.ok(Object.keys(item).every(k=>keys.includes(k)));assert.deepEqual(Object.keys(item.team).sort(),['_id','hackathon','name']);}
      for(const status of ['todo','in_progress','in_review','done'])assert.equal(d.summary[status],await Task.countDocuments({assigneeId:ids.users[1],teamId:{$in:ids.teams.slice(0,2)},status}));
      assert.equal(d.summary.completionRate,Math.round(d.summary.done/65*100));
      const noMatch=(await http('GET','/my-tasks?q=absentword')).data;assert.equal(noMatch.total,0);assert.equal(noMatch.summary.total,65);
      const empty=(await http('GET','/my-tasks',3)).data;assert.equal(empty.summary.completionRate,0);
    });
    await check('C-order','Exact four sort order against persisted independent comparator',async()=>{
      const records=await Task.find({assigneeId:ids.users[1],teamId:{$in:ids.teams.slice(0,2)}}).lean();
      for(const sort of ['priority','due_asc','due_desc','updated_desc']){
        let rows=[];for(let page=1;page<=2;page++)rows.push(...(await http('GET',`/my-tasks?limit=50&page=${page}&sort=${sort}`)).data.items);
        const now=new NativeDate();const date=t=>t.dueDate instanceof NativeDate?t.dueDate.getTime():null;
        const group=t=>t.status==='done'?3:date(t)===null?2:date(t)<now.getTime()?0:1;
        const expected=[...records].sort((a,b)=>{let n=0;if(sort==='priority'){n=group(a)-group(b);if(!n)n=group(a)<2?date(a)-date(b):new NativeDate(b.updatedAt)-new NativeDate(a.updatedAt);}else if(sort==='updated_desc')n=new NativeDate(b.updatedAt)-new NativeDate(a.updatedAt);else n=(date(a)===null)-(date(b)===null)||((date(a)||0)-(date(b)||0))*(sort==='due_desc'?-1:1);return n||String(a._id).localeCompare(String(b._id));});
        assert.deepEqual(rows.map(t=>t._id),expected.map(t=>String(t._id)));
      }
    });
    global.Date = class extends NativeDate { constructor(...args){super(...(args.length?args:[fixed.getTime()]));} static now(){return fixed.getTime();} };
    await check('C-boundaries','Exact now and +72h included, +72h+1ms excluded',async()=>{const owned=[];for(const delta of [-1,0,72*3600000,72*3600000+1]){const id=new mongoose.Types.ObjectId();ids.tasks.push(id);owned.push(String(id));await Task.collection.insertOne({_id:id,teamId:ids.teams[0],assigneeId:ids.users[1],title:'boundary',status:'in_review',dueDate:new NativeDate(fixed.getTime()+delta)});}const d=(await http('GET','/my-tasks?deadline=due_soon&limit=50')).data;const found=d.items.map(t=>t._id);assert.ok(!found.includes(owned[0]));assert.ok(found.includes(owned[1]));assert.ok(found.includes(owned[2]));assert.ok(!found.includes(owned[3]));});
    global.Date = NativeDate;
    await check('E-concurrency','Conflicting accept/review/reassign preserve persisted invariant',async()=>{
      const fresh=(await http('POST',route,0,input,201)).data;ids.tasks.push(fresh._id);
      const path=route+'/'+fresh._id;
      const accepts=await Promise.allSettled([http('PATCH',path+'/status',1,{status:'in_progress'}),http('PATCH',path+'/status',1,{status:'in_progress'})]);assert.equal(accepts.filter(x=>x.status==='fulfilled').length,1);
      await http('PATCH',path+'/status',1,{status:'in_review'});
      const reviews=await Promise.allSettled([http('POST',path+'/review',0,{decision:'approve',comment:'yes'}),http('POST',path+'/review',0,{decision:'reject',comment:'no'})]);assert.equal(reviews.filter(x=>x.status==='fulfilled').length,1);
      let row=await Task.findById(fresh._id).lean();assert.ok((row.status==='done'&&row.lastReviewDecision==='approved')||(row.status==='in_progress'&&row.lastReviewDecision==='rejected'));
      if(row.status==='done')await http('POST',path+'/reopen',0,{});
      await Promise.allSettled([http('PATCH',path,0,{assigneeId:String(ids.users[0])}),http('PATCH',path+'/status',1,{status:'in_review'})]);
      row=await Task.findById(fresh._id).lean();assert.equal(String(row.assigneeId),String(ids.users[0]));assert.equal(row.status,'todo');assert.equal(row.reviewComment,'');
    });
    global.Date = NativeDate;
    }
  } catch(error) { cases.push({id:'ENV',expected:'Complete setup/run',actual:error.message.slice(0,300),status:'BLOCKED',evidence:'RUNTIME INTEGRATION'}); }
  finally {
    global.Date = NativeDate;
    if(server)await new Promise(resolve=>server.close(resolve));
    if(mongoose.connection.name==='hackathonhub_mytasks_test') {try {await Task.deleteMany({_id:{$in:ids.tasks}});await Team.deleteMany({_id:{$in:ids.teams}});await Hackathon.deleteMany({_id:{$in:ids.hacks}});await User.deleteMany({_id:{$in:ids.users}});for (const [model, owned] of [[Task,ids.tasks],[Team,ids.teams],[Hackathon,ids.hacks],[User,ids.users]]) assert.equal(await model.countDocuments({_id:{$in:owned}}),0);cleanup='PASS: run-owned IDs removed';}catch{cleanup='FAILED';}}
    await mongoose.disconnect();
    fs.writeFileSync(require('node:path').resolve(__dirname,`../../docs/MYTASKS_FINAL_${process.env.MYTASKS_VERIFY_STAGE === 'remaining' ? 'A1' : 'A'}${process.env.MYTASKS_CASE_ID ? '_RERUN' : ''}_RESULTS.json`),JSON.stringify({database:'hackathonhub_mytasks_test',cleanup,cases},null,2));
    console.log(JSON.stringify({cleanup,pass:cases.filter(c=>c.status==='PASS').length,fail:cases.filter(c=>c.status==='FAIL').length,blocked:cases.filter(c=>c.status==='BLOCKED').length}));
  }
}
run();
