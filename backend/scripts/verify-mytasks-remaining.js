const assert = require('node:assert/strict');
const mongoose = require('mongoose');

module.exports = async function verifyRemaining({ http, check, ids, route, input, Task }) {
  const task = (await http('POST', route, 0, input, 201)).data;
  ids.tasks.push(task._id);
  const path = `${route}/${task._id}`;
  await http('PATCH', path + '/status', 1, { status: 'in_progress' });
  await http('PATCH', path + '/status', 1, { status: 'in_review' });
  async function unchanged(id, body, status = 400) {
    await check(id, `${status}; full persisted Task/review metadata unchanged`, async () => {
      const before = await Task.findById(task._id).lean();
      await http('POST', path + '/review', 0, body, status);
      assert.deepEqual(await Task.findById(task._id).lean(), before);
    });
  }
  await unchanged('A1-A01-missing', { decision: 'approve' });
  for (const [label, comment] of [['empty',''],['number',42],['null',null],['object',{}],['array',[]],['2001','x'.repeat(2001)]]) {
    await unchanged('A1-A-'+label, { decision: 'approve', comment });
  }
  await unchanged('A1-A08-decision', { decision: 'accept', comment: 'ok' });
  await check('A1-A09-2000', '2000-character rejection persisted verbatim', async () => {
    await http('POST', path + '/review', 0, { decision: 'reject', comment: 'x'.repeat(2000) });
    const row = await Task.findById(task._id).lean();
    assert.equal(row.reviewComment.length,2000); assert.equal(row.status,'in_progress');
  });
  await unchanged('A1-A10-state', { decision:'approve', comment:'ok' },409);
  await unchanged('A1-A11-invalid-after-review', { decision:'reject',comment:false });
  await check('A1-A12-edit-metadata', 'Same-assignee/title/description/deadline edit preserves review metadata', async () => {
    const before=await Task.findById(task._id).lean();
    await http('PATCH',path,0,{title:'Changed',description:'new description',dueDate:'2031-01-01T00:00:00Z',assigneeId:String(ids.users[1])});
    const after=await Task.findById(task._id).lean();
    for(const key of ['status','submittedAt','reviewedAt','lastReviewDecision','reviewComment']) assert.deepEqual(after[key],before[key]);
  });
  const legacy=[];
  for(const [name,status,date,review] of [
    ['legacy done','done','2020-01-01T00:00:00Z',{}],
    ['legacy no metadata','todo','2030-01-02T00:00:00Z',{}],
    ['legacy missing date','todo',undefined,{}],
    ['legacy rejected','todo','2030-01-03T00:00:00Z',{lastReviewDecision:'rejected',reviewComment:'old feedback'}],
    ['legacy offset','in_progress','2030-01-04T00:00:00Z',{}],
  ]) {
    const _id=new mongoose.Types.ObjectId();ids.tasks.push(_id);legacy.push(_id);
    await Task.collection.insertOne({_id,teamId:ids.teams[0],assigneeId:ids.users[1],title:name,status,...(date?{dueDate:new Date(date)}:{}),...review});
  }
  await check('A1-B01-read', 'Legacy optional fields omitted; done not backfilled; raw DB unchanged', async()=>{
    const before=await Task.collection.find({_id:{$in:legacy}}).toArray();
    const d=(await http('GET','/my-tasks?limit=50')).data;
    for(const id of legacy){const item=d.items.find(t=>t._id===String(id));assert.ok(item);if(![String(legacy[3])].includes(String(id))){assert.ok(!Object.hasOwn(item,'reviewedAt'));assert.ok(!Object.hasOwn(item,'reviewComment'));}}
    assert.deepEqual(await Task.collection.find({_id:{$in:legacy}}).toArray(),before);
    assert.equal(d.summary.total,6);assert.equal(d.summary.done,1);assert.equal(d.summary.todo,3);assert.equal(d.summary.in_progress,2);assert.equal(d.summary.in_review,0);assert.equal(d.summary.completionRate,17);
  });
  await check('A1-B02-missing-date','Missing dueDate visible in none filter, omitted in DTO, excluded from range',async()=>{
    const none=(await http('GET','/my-tasks?deadline=none')).data;assert.equal(none.total,1);assert.equal(none.items[0]._id,String(legacy[2]));assert.ok(!Object.hasOwn(none.items[0],'dueDate'));
    const range=(await http('GET','/my-tasks?dueFrom=2010-01-01T00:00:00Z&limit=50')).data;assert.ok(!range.items.some(t=>t._id===String(legacy[2])));
  });
  await check('A1-B03-valid-legacy-actions','Pre-MT1 rejected todo can accept/resubmit; prior feedback retained',async()=>{
    const p=route+'/'+legacy[3];await http('PATCH',p+'/status',1,{status:'in_progress'});await http('PATCH',p+'/status',1,{status:'in_review'});const row=await Task.findById(legacy[3]).lean();assert.equal(row.reviewComment,'old feedback');assert.equal(row.lastReviewDecision,'rejected');
  });
  await check('A1-B04-done-edit','Legacy done ordinary edit preserves status without manufacturing approved result',async()=>{
    await http('PATCH',route+'/'+legacy[0],0,{title:'Legacy edited'});const row=await Task.findById(legacy[0]).lean();assert.equal(row.status,'done');assert.notEqual(row.lastReviewDecision,'approved');assert.ok(row.reviewedAt == null, 'Optional reviewedAt may be null or omitted; never a fabricated timestamp');
  });
  const invalid=[
    ['bad-from','dueFrom=bad'],['bad-to','dueTo=bad'],['calendar-to','dueTo=2030-02-30T00:00:00Z'],
    ['no-timezone','dueFrom=2030-01-01T00:00:00'],['reverse','dueFrom=2031-01-01T00:00:00Z&dueTo=2030-01-01T00:00:00Z'],
    ['equal','dueFrom=2030-01-01T00:00:00Z&dueTo=2030-01-01T00:00:00Z'],
    ['equal-offset','dueFrom=2030-01-01T07:00:00%2B07:00&dueTo=2030-01-01T00:00:00Z'],
    ['duplicate','dueTo=2030-01-01T00:00:00Z&dueTo=2031-01-01T00:00:00Z'],
    ['none-to','deadline=none&dueTo=2031-01-01T00:00:00Z'],
    ['overdue-conflict','deadline=overdue&overdue=true'],
  ];
  for(const [name,q] of invalid)await check('A1-C-invalid-'+name,'Invalid/conflicting query400',()=>http('GET','/my-tasks?'+q,1,undefined,400));
  const combinations=[
    ['from-only','dueFrom=2030-01-02T00:00:00Z',{dueDate:{$gte:new Date('2030-01-02T00:00:00Z')}}],
    ['to-only','dueTo=2030-01-04T00:00:00Z',{dueDate:{$lt:new Date('2030-01-04T00:00:00Z')}}],
    ['offset','dueFrom=2030-01-02T07:00:00%2B07:00&dueTo=2030-01-04T07:00:00%2B07:00',{dueDate:{$gte:new Date('2030-01-02T00:00:00Z'),$lt:new Date('2030-01-04T00:00:00Z')}}],
    ['status','status=in_review&dueFrom=2030-01-01T00:00:00Z',{status:'in_review',dueDate:{$gte:new Date('2030-01-01T00:00:00Z')}}],
    ['team','teamId='+ids.teams[0]+'&dueFrom=2030-01-01T00:00:00Z',{dueDate:{$gte:new Date('2030-01-01T00:00:00Z')}}],
    ['empty-team','teamId='+ids.teams[1]+'&dueFrom=2030-01-01T00:00:00Z',{teamId:ids.teams[1],dueDate:{$gte:new Date('2030-01-01T00:00:00Z')}}],
    ['legacy-false','overdue=false&dueTo=2030-01-04T00:00:00Z',{dueDate:{$lt:new Date('2030-01-04T00:00:00Z')}}],
  ];
  for(const [name,q,extra] of combinations)await check('A1-C-'+name,'Date/filter intersection before pagination; all pages match DB',async()=>{
    const scope={assigneeId:ids.users[1],teamId:{$in:ids.teams.slice(0,2)},...extra};const expected=await Task.find(scope).sort({dueDate:1,_id:1}).lean();let items=[];
    for(let page=1;page<=Math.max(1,expected.length);page++){const d=(await http('GET',`/my-tasks?${q}&sort=due_asc&limit=1&page=${page}`)).data;assert.equal(d.total,expected.length);assert.equal(d.summary.total,6);items.push(...d.items);}
    assert.deepEqual(items.map(t=>t._id),expected.map(t=>String(t._id)));
  });
  for(const deadline of ['due_soon','overdue'])await check('A1-C-intersect-'+deadline,'Range and deadline/legacy-overdue intersect using response asOf',async()=>{
    const q=deadline==='overdue'?'overdue=true':'deadline=due_soon';
    const d=(await http('GET',`/my-tasks?${q}&dueFrom=2010-01-01T00:00:00Z&dueTo=2040-01-01T00:00:00Z`)).data;
    const now=new Date(d.asOf);const bounds=deadline==='overdue'?{$gte:new Date('2010-01-01T00:00:00Z'),$lt:now}:{$gte:now,$lte:new Date(now.getTime()+72*3600000)};
    const count=await Task.countDocuments({assigneeId:ids.users[1],teamId:{$in:ids.teams.slice(0,2)},status:{$ne:'done'},dueDate:bounds});assert.equal(d.total,count);
  });
};
