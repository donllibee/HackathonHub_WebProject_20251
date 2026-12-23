const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { spawn } = require('node:child_process');
const path = require('node:path');
const createApp = require('../src/app');
const readConfig = require('../src/config/env');
const { startServer } = require('../src/server');

const origin = 'http://localhost:5173';
const validEnv = { JWT_SECRET: 'foundation-test-secret-only-32-bytes', AUTH_RATE_KEY_SECRET: 'foundation-rate-fixture-only-32-bytes', PORT: '5000', MONGODB_URI: 'mongodb://127.0.0.1:1/foundation_test', CLIENT_ORIGIN: origin };

// Health success below uses an explicit test double, never a real Atlas connection.
async function withApp(options, check) {
  const app = createApp({ clientOrigin: origin, authSecurityConfig: require('../src/config/authSecurity').readSecurity(validEnv), recoveryConfig: null, emailChangeConfig: null, ...options });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  try {
    await check(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

test('config defaults, valid Atlas scheme, JWT not needed in Phase 1', () => {
  const config = readConfig({ MONGODB_URI: 'mongodb+srv://example.invalid/foundation_test' });
  assert.equal(config.port, 5000);
  assert.equal(config.clientOrigin, origin);
});

test('config rejects missing URI, invalid scheme, port and origin', () => {
  assert.throws(() => readConfig({}), /MONGODB_URI/);
  assert.throws(() => readConfig({ ...validEnv, MONGODB_URI: 'https://example.invalid' }), /MONGODB_URI/);
  for (const port of ['0', '-1', '65536', 'abc', '1.5']) {
    assert.throws(() => readConfig({ ...validEnv, PORT: port }), /PORT/);
  }
  for (const clientOrigin of ['invalid', 'ftp://localhost', origin + '/', origin + '/path']) {
    assert.throws(() => readConfig({ ...validEnv, CLIENT_ORIGIN: clientOrigin }), /CLIENT_ORIGIN/);
  }
});

test('production requires an explicit public HTTPS CORS origin and accepts Render PORT', () => {
  for (const CLIENT_ORIGIN of [undefined, 'http://localhost:5173', 'http://app.example.invalid', 'https://localhost']) {
    assert.throws(() => readConfig({ ...validEnv, NODE_ENV: 'production', CLIENT_ORIGIN }), /CLIENT_ORIGIN/);
  }
  const config = readConfig({ ...validEnv, NODE_ENV: 'production', CLIENT_ORIGIN: 'https://app.example.invalid', PORT: '10000' });
  assert.equal(config.port, 10000);
  assert.equal(config.clientOrigin, 'https://app.example.invalid');
});

test('health returns exact contract with simulated connected DB', async () => {
  await withApp({ isDatabaseReady: () => true }, async (url) => {
    const response = await fetch(url + '/api/health');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-powered-by'), null);
  });
});

test('health never returns ok when DB disconnects', async () => {
  let connected = true;
  await withApp({ isDatabaseReady: () => connected }, async (url) => {
    assert.equal((await fetch(url + '/api/health')).status, 200);
    connected = false;
    const response = await fetch(url + '/api/health');
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { message: 'Database chưa sẵn sàng.' });
  });
});

test('default health uses real disconnected Mongoose state', async () => {
  await withApp({}, async (url) => {
    assert.equal((await fetch(url + '/api/health')).status, 503);
  });
});

test('CORS allows configured origin and preflight', async () => {
  await withApp({ isDatabaseReady: () => true }, async (url) => {
    const response = await fetch(url + '/api/health', { headers: { Origin: origin } });
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    const preflight = await fetch(url + '/api/health', {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'GET' },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
  });
});

test('CORS rejects another origin without allowing it', async () => {
  await withApp({ isDatabaseReady: () => true }, async (url) => {
    const response = await fetch(url + '/api/health', { headers: { Origin: 'https://example.invalid' } });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
    assert.deepEqual(await response.json(), { message: 'Origin không được phép.' });
  });
});

test('unknown endpoints remain JSON 404', async () => {
  await withApp({}, async (url) => {
    for (const endpoint of ['/api/missing']) {
      const response = await fetch(url + endpoint);
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { message: 'Không tìm thấy endpoint.' });
    }
  });
});

test('malformed and oversized JSON return safe errors', async () => {
  await withApp({}, async (url) => {
    const malformed = await fetch(url + '/api/unknown', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad',
    });
    assert.equal(malformed.status, 400);
    assert.deepEqual(await malformed.json(), { message: 'JSON không hợp lệ.' });
    const large = await fetch(url + '/api/unknown', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'x'.repeat(110000) }),
    });
    assert.equal(large.status, 413);
    assert.deepEqual(await large.json(), { message: 'Request quá lớn.' });
  });
});

test('unexpected error does not expose internal details', async () => {
  await withApp({ isDatabaseReady: () => { throw new Error('sensitive-internal-value'); } }, async (url) => {
    const response = await fetch(url + '/api/health');
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { message: 'Lỗi máy chủ.' });
  });
});

test('startup awaits DB connection and indexes before creating app and listening (test doubles)', async () => {
  const steps = [];
  const server = new EventEmitter();
  let finishConnection;
  let finishIndexes;
  const connected = new Promise((resolve) => { finishConnection = resolve; });
  const indexed = new Promise((resolve) => { finishIndexes = resolve; });
  const started = startServer({
    env: validEnv,
    initIndexes: async () => { steps.push('indexes'); await indexed; steps.push('indexed'); },
    connect: async () => { steps.push('connect'); await connected; steps.push('connected'); },
    makeApp: () => {
      steps.push('app');
      return { listen: (port, callback) => { steps.push('listen'); queueMicrotask(callback); return server; } };
    },
  });
  assert.deepEqual(steps, ['connect']);
  finishConnection();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(steps, ['connect', 'connected', 'indexes']);
  finishIndexes();
  assert.equal(await started, server);
  assert.deepEqual(steps, ['connect', 'connected', 'indexes', 'indexed', 'app', 'listen']);
});

test('DB failure prevents app creation and listen', async () => {
  let appCreated = false;
  await assert.rejects(startServer({
    env: validEnv,
    initIndexes: async () => {},
    connect: async () => { throw new Error('connection failed'); },
    makeApp: () => { appCreated = true; },
  }), /connection failed/);
  assert.equal(appCreated, false);
});

test('invalid config fails before any DB connection attempt', async () => {
  let attempted = false;
  await assert.rejects(startServer({ env: {}, connect: async () => { attempted = true; } }), /MONGODB_URI/);
  assert.equal(attempted, false);
});

test('Auth startup rejects missing or short JWT secret before connecting', async () => {
  for (const JWT_SECRET of ['', 'short']) {
    let attempted = false;
    await assert.rejects(startServer({ env: { ...validEnv, JWT_SECRET }, connect: async () => { attempted = true; } }), /JWT_SECRET/);
    assert.equal(attempted, false);
  }
});

function runServer(env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['src/server.js'], {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, ...env },
      windowsHide: true,
    });
    let output = '';
    child.stdout.on('data', (data) => { output += data; });
    child.stderr.on('data', (data) => { output += data; });
    const timer = setTimeout(() => { child.kill(); reject(new Error('Startup did not exit on failure')); }, 15000);
    child.once('error', (error) => { clearTimeout(timer); reject(error); });
    child.once('exit', (code) => { clearTimeout(timer); resolve({ code, output }); });
  });
}

test('real CLI exits safely when URI is empty', async () => {
  const result = await runServer({ MONGODB_URI: '', CLIENT_ORIGIN: origin });
  assert.equal(result.code, 1);
  assert.match(result.output, /Không thể khởi động backend/);
  assert.doesNotMatch(result.output, /Backend đang chạy|at .*\.js:/);
});

test('real driver connection failure exits without logging URI or credentials', async () => {
  // A local closed port, not Atlas. This exercises the real Mongoose failure path.
  const result = await runServer({ ...validEnv, MONGODB_URI: 'mongodb://test_user:private_test_value@127.0.0.1:1/foundation_test' });
  assert.equal(result.code, 1);
  assert.match(result.output, /Không thể khởi động backend/);
  assert.doesNotMatch(result.output, /Backend đang chạy|private_test_value|mongodb:\/\//);
});
