const path = require('node:path');
const mongoose = require('mongoose');
const createApp = require('./app');
const connectDB = require('./config/db');
const readConfig = require('./config/env');
const { startHackathonSyncScheduler } = require('./services/hackathonSync');

async function initializeIndexes() {
  await Promise.all(['User', 'Registration', 'Hackathon', 'AuthRateLimit', 'Team', 'TeamJoinRequest']
    .map(name => require(`./models/${name}`).init()));
}

async function startServer({ env = process.env, connect = connectDB, makeApp = createApp, initIndexes = initializeIndexes } = {}) {
  const config = readConfig(env);
  const recoveryConfig = require('./config/recovery')(env);
  const emailChangeConfig = require('./config/emailChange')(env);
  const authSecurityConfig = require('./config/authSecurity').readSecurity(env);
  if (!env.JWT_SECRET || Buffer.byteLength(env.JWT_SECRET) < 32) throw new Error('JWT_SECRET needs at least 32 bytes');
  await connect(config.mongodbUri);
  await initIndexes();
  await require('./services/loginSecurity').prepareDummyHash();
  const app = makeApp({ clientOrigin: config.clientOrigin, recoveryConfig, authSecurityConfig, emailChangeConfig });
  return new Promise((resolve, reject) => {
    const server = app.listen(config.port, () => resolve(server));
    server.on('error', reject);
  });
}

if (require.main === module) {
  require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
  startServer().then((server) => {
    const syncScheduler = startHackathonSyncScheduler();
    console.log(`Backend đang chạy tại http://localhost:${server.address().port}`);
    async function shutdown() {
      syncScheduler.stop();
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      });
    }
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  }).catch(async () => {
    // Do not print raw driver errors: they can contain credentials or the URI.
    console.error('Không thể khởi động backend. Kiểm tra PORT, CLIENT_ORIGIN, MONGODB_URI, JWT_SECRET, AUTH_RATE_KEY_SECRET, AUTH_TRUST_PROXY, quyền Atlas và cấu hình PASSWORD_RECOVERY_ENABLED/Brevo trong backend/.env.');
    await mongoose.disconnect();
    process.exitCode = 1;
  });
}

module.exports = { startServer };
