const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env'), quiet: true });
const Task = require('../src/models/Task');
const Team = require('../src/models/Team');
const Hackathon = require('../src/models/Hackathon');
const { list } = require('../src/controllers/personalTasks.controller');

test('MyTasks global overdue count agrees with deadline filter across pages and excludes done/missing dates/other scopes (real DB)', async () => {
  const id = () => new mongoose.Types.ObjectId();
  const owner = id(), other = id(), team = id(), inaccessible = id(), hackathon = id();
  const ids = [];
  try {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: 'hackathonhub_mytasks_test', serverSelectionTimeoutMS: 5000 });
    assert.equal(mongoose.connection.name, 'hackathonhub_mytasks_test');
    await Team.collection.insertMany([{ _id: team, name: 'Overdue test', memberIds: [owner], hackathonId: hackathon }, { _id: inaccessible, memberIds: [other], hackathonId: hackathon }]);
    await Hackathon.collection.insertOne({ _id: hackathon, title: 'Overdue test' });
    const rows = [
      ...Array.from({ length: 25 }, (_, i) => ({ status: ['todo', 'in_progress', 'in_review'][i % 3], dueDate: new Date('2020-01-01') })),
      { status: 'done', dueDate: new Date('2020-01-01') },
      { status: 'todo', dueDate: null }, { status: 'todo' },
      { status: 'todo', dueDate: new Date('2099-01-01') },
      { status: 'todo', dueDate: new Date('2020-01-01'), assigneeId: other },
      { status: 'todo', dueDate: new Date('2020-01-01'), teamId: inaccessible },
    ].map(row => { const _id = id(); ids.push(_id); return { _id, teamId: team, assigneeId: owner, title: 'Test', ...row }; });
    await Task.collection.insertMany(rows);
    const read = async query => { let data; await list({ user: { _id: owner }, query }, { json: value => { data = value.data; } }); return data; };
    const first = await read({ limit: '20' });
    assert.equal(first.items.length, 20); assert.equal(first.summary.total, 29); assert.equal(first.summary.overdue, 25);
    const second = await read({ page: '2', limit: '20', deadline: 'overdue' });
    assert.equal(second.items.length, 5); assert.equal(second.total, 25); assert.deepEqual(second.summary, first.summary);
    const done = await read({ status: 'done', deadline: 'overdue' });
    assert.equal(done.total, 0); assert.equal(done.summary.overdue, 25);
    await Task.collection.deleteMany({ _id: { $in: ids } });
    const empty = await read({}); assert.equal(empty.summary.overdue, 0); assert.equal(empty.summary.total, 0);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await Task.collection.deleteMany({ _id: { $in: ids } });
      await Team.collection.deleteMany({ _id: { $in: [team, inaccessible] } });
      await Hackathon.collection.deleteOne({ _id: hackathon });
    }
    await mongoose.disconnect();
  }
});
