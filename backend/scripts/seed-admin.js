const path = require('node:path');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const User = require('../src/models/User');
async function seedAdmin(env = process.env) {
  const input = require('../src/utils/validateAuth')({ name: env.ADMIN_NAME, email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }, ['name', 'email', 'password']);
  if (await User.exists({ email: input.email })) throw new Error('Existing account; no changes made');
  return User.create({ name: input.name, email: input.email, passwordHash: await bcrypt.hash(input.password, 12), role: 'admin' });
}
if (require.main === module) {
  (async () => {
    try {
      await require('../src/config/db')(require('../src/config/env')().mongodbUri);
      await User.init();
      await seedAdmin();
      console.log('Admin created. Existing accounts were not modified.');
    } catch { console.error('Admin seed failed. Check local ADMIN_* configuration; existing accounts are never promoted or overwritten.'); process.exitCode = 1; }
    finally { await mongoose.disconnect(); }
  })();
}
module.exports = seedAdmin;
