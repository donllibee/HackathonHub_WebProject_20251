// Dedicated Admin Final.1: real MongoDB, owned IDs only; never drop collections.
const a = require('node:assert/strict');
const m = require('mongoose');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env'), quiet: true });
m.set('autoIndex', false); m.set('autoCreate', false);
const User = require('../src/models/User');
const Hackathon = require('../src/models/Hackathon');
const Team = require('../src/models/Team');
const Task = require('../src/models/Task');
const Registration = require('../src/models/Registration');
const models = [User, Hackathon, Team, Task, Registration];
const owned = new Map(models.map(model => [model, []]));
const tag = 'admin-final1-' + randomBytes(8).toString('hex');
const target = 'hackathonhub_admin_test';
let server, checks = 0, stage = 'preflight';
function check(value) { a.ok(value); checks++; }
function id(model) { const value = new m.Types.ObjectId(); owned.get(model).push(value); return value; }
async function counts() { return { userCount: await User.countDocuments({}), hackathonCount: await Hackathon.countDocuments({}), teamCount: await Team.countDocuments({}), taskCount: await Task.countDocuments({}), registrationRecordCount: await Registration.countDocuments({}), visibleHackathonCount: await Hackathon.countDocuments({archived:false}), archivedHackathonCount: await Hackathon.countDocuments({archived:true}) }; }
(async () => {
 try {
  const uri = process.env.ADMIN_TEST_MONGODB_URI || process.env.MONGODB_URI;
  if (!uri) throw Error('missing credential');
  await m.connect(uri, { dbName: target, autoIndex:false, autoCreate:false, serverSelectionTimeoutMS:8000 });
  a.equal(m.connection.name, target);
  const status = await m.connection.db.command({ connectionStatus:1, showPrivileges:true });
  const grants = (status.authInfo?.authenticatedUserPrivileges || []).filter(p => p.resource?.anyResource || p.resource?.db === target || p.resource?.db === '');
  for (const action of ['find','insert','update','remove']) a.ok(grants.some(p=>p.actions.includes(action)));
  console.log('Authorized dedicated database: ' + target);
  const baseline = await counts();
  stage = 'fixtures';
  const adminId = id(User), memberId = id(User), secondId = id(User);
  await User.create([
   {_id:adminId,name:'Nguyễn Hoàng Dương '+tag,email:tag+'-admin@example.invalid',role:'admin',passwordHash:'test-only-no-login',authVersion:4,profileRevision:2,profile:{headline:'Preserve headline',bio:'Preserve bio',organization:'Private organization',skills:['JavaScript'],avatarColor:'indigo'},privacy:{visibility:'private',showEmail:false,showSocialLinks:false,showActivity:false},loginFailedAttempts:2},
   {_id:memberId,name:'Member '+tag,email:tag+'-member@example.invalid',role:'user',onboardingCompleted:true,passwordHash:'test-only-no-login'},
   {_id:secondId,name:'Second '+tag,email:tag+'-second@example.invalid',role:'user',onboardingCompleted:true,passwordHash:'test-only-no-login'}
  ]);
  const jwt = require('jsonwebtoken'); process.env.JWT_SECRET = randomBytes(48).toString('hex');
  const token = (uid, version=0) => jwt.sign({userId:String(uid),authVersion:version},process.env.JWT_SECRET,{expiresIn:'5m'});
  const admin = token(adminId,4), member = token(memberId);
  const app = require('../src/app')({clientOrigin:'http://client.test',authSecurityConfig:{trustProxy:false},recoveryConfig:{},emailChangeConfig:null});
  server=app.listen(0,'127.0.0.1'); await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/api';
  async function req(path,bearer=admin,method='GET',body) {
   const response=await fetch(base+path,{method,headers:{...(bearer?{Authorization:'Bearer '+bearer}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
   return {status:response.status,body:await response.json()};
  }
  const payload={title:tag+' Hackathon Vietnam .*',organizer:'Example Org',topic:'FinTech Web Development',format:'online',location:'Vietnam',description:'Owned fixture',registrationUrl:'https://example.invalid/register',registrationDeadline:'2030-01-01T00:00:00Z',startDate:'2030-02-01T00:00:00Z',endDate:'2030-02-02T00:00:00Z'};
  stage='DB02 create';
  const created=await req('/hackathons',admin,'POST',payload); a.equal(created.status,201);
  const hackId=created.body.data._id; owned.get(Hackathon).push(new m.Types.ObjectId(hackId)); checks++;
  const relatedId=id(Hackathon); await Hackathon.create({_id:relatedId,...payload,title:tag+' Other',archived:true});
  const teamId=id(Team),taskId=id(Task),regId=id(Registration);
  await Team.create({_id:teamId,name:tag,hackathonId:hackId,leaderId:memberId,memberIds:[memberId]});
  await Task.create({_id:taskId,teamId,title:tag,assigneeId:memberId,dueDate:new Date('2030-01-01')});
  await Registration.create({_id:regId,userId:memberId,hackathonId:hackId,status:'saved'});
  stage='DB01 statistics';
  const expected=await counts(); const stats=await req('/admin/statistics'); a.equal(stats.status,200); a.deepEqual(stats.body.data,expected); checks++;
  for(const [key,delta] of Object.entries({userCount:3,hackathonCount:2,teamCount:1,taskCount:1,registrationRecordCount:1,visibleHackathonCount:1,archivedHackathonCount:1})) { a.equal(expected[key]-baseline[key],delta);checks++; }
  console.log('DB01 PASS');
  stage='DB02 lifecycle';
  const url='/hackathons/'+hackId;
  for (const [method,suffix,body] of [['PATCH','',{title:tag+' Edited Hackathon Vietnam .*'}],['DELETE','',null],['PATCH','',{description:'Archived edit'}]]) { a.equal((await req(url+suffix,admin,method,body)).status,200);checks++; }
  check((await Hackathon.findById(hackId).lean()).archived===true);
  a.equal((await req(url,member)).status,404);checks++;
  for(let i=0;i<2;i++) {a.equal((await req(url+'/restore',admin,'POST')).status,200);checks++;}
  const restored=await Hackathon.findById(hackId).lean(); check(restored.archived===false);
  for(const field of ['registrationDeadline','startDate','endDate']) {a.equal(+restored[field],Date.parse(payload[field]));checks++;}
  a.equal((await req(url,member)).status,200);checks++;
  for(const [model,fixtureId] of [[Team,teamId],[Task,taskId],[Registration,regId]]) {check(await model.exists({_id:fixtureId}));}
  a.equal(await Hackathon.countDocuments({_id:{$in:owned.get(Hackathon)}}),2);checks++;
  console.log('DB02 PASS');
  stage='DB03 users/RBAC';
  a.equal((await req('/admin/users',member)).status,403);checks++;
  a.equal((await req('/admin/users',null)).status,401);checks++;
  const list=await req('/admin/users?q='+tag+'&limit=1');a.equal(list.status,200);a.equal(list.body.data.total,3);a.equal(list.body.data.items.length,1);checks++;
  a.deepEqual(Object.keys(list.body.data.items[0]).sort(),['_id','name','email','role','createdAt'].sort());checks++;
  const all=await req('/admin/users?q='+tag+'&limit=50');
  const sorted=await User.find({_id:{$in:owned.get(User)}}).sort({createdAt:-1,_id:-1}).lean();
  a.deepEqual(all.body.data.items.map(x=>x._id),sorted.map(x=>String(x._id)));checks++;
  const roles=await req('/admin/users?q='+tag+'&role=user');a.equal(roles.body.data.total,2);check(roles.body.data.items.every(x=>x.role==='user'));
  const page2=await req('/admin/users?q='+tag+'&limit=1&page=2');check(page2.body.data.items[0]._id!==list.body.data.items[0]._id);
  console.log('DB03 PASS');
  stage='DB04 search';
  for(const query of ['q='+encodeURIComponent(tag+' edited hack'),'q='+tag+'&topic=tech','q='+tag+'&topic=velop','q='+encodeURIComponent(tag+' Edited Hackathon Vietnam .*')]) {const r=await req('/admin/hackathons?'+query+'&archived=false&limit=1');a.equal(r.status,200);a.equal(r.body.data.total,1);a.equal(r.body.data.items[0]._id,hackId);checks++;}
  const archived=await req('/admin/hackathons?q='+tag+'&archived=true');a.equal(archived.body.data.total,1);checks++;
  const publicList=await req('/hackathons?q='+tag,member);a.equal(publicList.body.data.total,1);checks++;
  for(const q of ['ương',tag+'-admin@example','  '+tag+'-ADMIN@EXAMPLE  ']) {const r=await req('/admin/users?q='+encodeURIComponent(q));check(r.body.data.items.some(x=>x._id===String(adminId)));}
  const noMatch=await req('/admin/hackathons?q='+tag+'nomatch');a.equal(noMatch.body.data.total,0);checks++;
  console.log('DB04 PASS (no location/organization search exists)');
  stage='DB05 profile preservation';
  const before=await User.collection.findOne({_id:adminId});
  const changed=await req('/profile/me',admin,'PATCH',{revision:2,name:'Updated '+tag,profile:{avatarColor:'emerald'}});a.equal(changed.status,200);a.equal(changed.body.data.revision,3);checks++;
  const after=await User.collection.findOne({_id:adminId});
  a.equal(after.name,'Updated '+tag);a.equal(after.profile.avatarColor,'emerald');checks++;
  const comparable=value=>{const copy=structuredClone(value);delete copy.name;delete copy.updatedAt;delete copy.profileRevision;delete copy.profile.avatarColor;return JSON.stringify(copy);};
  a.equal(comparable(after),comparable(before));checks++;
  a.equal((await req('/profile/me',admin,'PATCH',{revision:2,name:'stale'})).status,409);checks++;
  console.log('DB05 PASS');
  console.log('Database integration checks passed: '+checks);
 } catch(error) { console.log(JSON.stringify({result:'FAIL/BLOCKED',stage,errorName:error.name,code:error.code||null,checksPassed:checks}));process.exitCode=1;
 } finally {
  if(server) await new Promise(resolve=>server.close(resolve));
  if(m.connection.readyState===1 && m.connection.name===target) {
   try {for(const model of [Task,Registration,Team,Hackathon,User]) {const ids=owned.get(model);if(ids.length) {await model.deleteMany({_id:{$in:ids}});a.equal(await model.countDocuments({_id:{$in:ids}}),0);}}
    console.log('Cleanup verified: all owned fixture IDs absent; no database/collection dropped');
   }catch(error){console.log('CLEANUP FAILED: owned fixture IDs require recovery; run tag '+tag);process.exitCode=1;}
  }
  await m.disconnect();
 }
})();
