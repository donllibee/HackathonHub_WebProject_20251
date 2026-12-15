const path = require('node:path');
const mongoose = require('mongoose');
const createApp = require('./app');
const connectDB = require('./config/db');
const readConfig = require('./config/env');

async function startServer({ env = process.env, connect = connectDB, makeApp = createApp, initUsers = () => Promise.all([require('./models/User').init(), require('./models/Registration').init()]) } = {}) {
  const config = readConfig(env);
  if (!env.JWT_SECRET || Buffer.byteLength(env.JWT_SECRET) < 32) throw new Error('JWT_SECRET needs at least 32 bytes');
  await connect(config.mongodbUri);
  await initUsers();
  const app = makeApp({ clientOrigin: config.clientOrigin });
  return new Promise((resolve, reject) => {
    const server = app.listen(config.port, () => resolve(server));
    server.on('error', reject);
  });
}

if (require.main === module) {
  require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
  startServer().then((server) => {
    console.log(`Backend đang chạy tại http://localhost:${server.address().port}`);
    async function shutdown() {
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      });
    }
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  }).catch(async () => {
    // Do not print raw driver errors: they can contain credentials or the URI.
    console.error('Không thể khởi động backend. Kiểm tra PORT, CLIENT_ORIGIN, MONGODB_URI, JWT_SECRET và quyền truy cập Atlas trong backend/.env.');
    await mongoose.disconnect();
    process.exitCode = 1;
  });
}

module.exports = { startServer };
