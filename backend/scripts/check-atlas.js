// Explicit integration check. Requires backend/.env; never runs in npm test.
// Only pings the database and calls a temporary local HTTP server; no data writes.
const path = require('node:path');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const mongoose = require('mongoose');
const createApp = require('../src/app');
const connectDB = require('../src/config/db');
const readConfig = require('../src/config/env');

require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });

async function checkAtlas() {
  let server;
  try {
    const config = readConfig();
    await connectDB(config.mongodbUri);
    assert.equal(mongoose.connection.readyState, 1);
    assert.equal((await mongoose.connection.db.command({ ping: 1 })).ok, 1);
    console.log('PASS Atlas: real Mongoose connection and database ping.');

    const app = createApp({ clientOrigin: config.clientOrigin });
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}/api/health`;

    const connected = await fetch(url, { headers: { Origin: config.clientOrigin } });
    assert.equal(connected.status, 200);
    assert.deepEqual(await connected.json(), { status: 'ok' });
    assert.equal(connected.headers.get('access-control-allow-origin'), config.clientOrigin);
    console.log('PASS health: exact 200 contract and configured CORS with real DB.');

    // Disconnect this script's own connection, not the running backend process.
    await mongoose.disconnect();
    const disconnected = await fetch(url);
    assert.equal(disconnected.status, 503);
    assert.deepEqual(await disconnected.json(), { message: 'Database chưa sẵn sàng.' });
    console.log('PASS health: real Mongoose disconnect returns 503, never false success.');
  } catch {
    // Never print driver errors, connection strings or environment values.
    console.error('FAIL Atlas integration check. Verify local configuration and Atlas access. Details suppressed.');
    process.exitCode = 1;
  } finally {
    if (server) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  }
}

checkAtlas();
