// SP3 TC-169: real Express routing/controller/error handler, isolated model double.
// No database connection, scheduler, provider, or persistent fixture.
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const assert = require('node:assert/strict');
const Hackathon = require(path.join(root, 'backend/src/models/Hackathon'));
const createApp = require(path.join(root, 'backend/src/app'));
const readSecurity = require(path.join(root, 'backend/src/config/authSecurity')).readSecurity;
async function main() {
  const original = Hackathon.exists;
  const queries = [];
  Hackathon.exists = async query => { queries.push(query); return null; };
  const app = createApp({ clientOrigin: 'http://localhost:5173',
    authSecurityConfig: readSecurity({ AUTH_RATE_KEY_SECRET: 'sp3-isolated-fixture-key-at-least-32-bytes' }),
    recoveryConfig: null, emailChangeConfig: null });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening', resolve));
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/hackathons/507f1f77bcf86cd799439011/public-teams`);
    const body = await response.json();
    assert.deepEqual(queries, [{ _id: '507f1f77bcf86cd799439011', archived: false }]);
    assert.equal(response.status, 500);
    assert.deepEqual(body, { message: 'Lỗi máy chủ.' });
    console.log(JSON.stringify({ testCase: 'TC-169', related: 'GAP-17; FR-13; NFR-10; API-12',
      method: 'GET', path: '/api/hackathons/:id/public-teams',
      expectedBusinessStatus: 404, actualStatus: response.status, body,
      status: 'FAIL', classification: 'Confirmed Application Defect',
      environment: 'Loopback HTTP; Hackathon.exists double returns null for absent non-archived match; no DB',
      archivedLimitation: 'Query excludes archived records; no actual archived DB fixture verified',
      reproductionConfirmed: true, cleanup: 'server closed; model restored; no persistent fixtures' }, null, 2));
  } finally {
    Hackathon.exists = original;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(() => { console.error('SP3 reproduction harness failed; inspect isolated harness.'); process.exitCode = 1; });
