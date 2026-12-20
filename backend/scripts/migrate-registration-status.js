// Manual only: no application startup hook, no model/index initialization.
require('dotenv').config();
const mongoose = require('mongoose');

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const database = args.find(arg => arg.startsWith('--database='))?.slice(11);
  const confirm = args.find(arg => arg.startsWith('--confirm='))?.slice(10);
  if (!database || args.some(arg => !['--dry-run', '--apply'].includes(arg)
    && !arg.startsWith('--database=') && !arg.startsWith('--confirm='))
    || (apply && (args.includes('--dry-run') || confirm !== database))) {
    throw new Error('Use --database=NAME --dry-run or --database=NAME --apply --confirm=NAME.');
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
  await mongoose.connect(process.env.MONGODB_URI, { dbName: database, autoIndex: false, autoCreate: false });
  const db = mongoose.connection.db;
  if (db.databaseName !== database) throw new Error('Database confirmation failed.');
  const collection = db.collection('registrations');
  const filter = { status: 'preparing' };
  const before = await collection.countDocuments(filter);
  console.log(JSON.stringify({ database, mode: apply ? 'apply' : 'dry-run', candidates: before }));
  const result = apply ? await collection.updateMany(filter, { $set: { status: 'saved' } }) : null;
  const remaining = await collection.countDocuments(filter);
  console.log(JSON.stringify({ database, matched: result?.matchedCount ?? 0, modified: result?.modifiedCount ?? 0, remaining }));
  if (apply && remaining) throw new Error('Legacy records remain; stop old writers and rerun.');
}

main().catch(error => {
  // Driver errors can contain connection details; do not print them.
  console.error(error.message.startsWith('Use ') || error.message === 'MONGODB_URI is required.'
    ? error.message : 'Migration failed. Verify target/access and inspect counts before retrying.');
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
