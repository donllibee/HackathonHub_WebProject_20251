const path = require('node:path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const Hackathon = require('../src/models/Hackathon');
const { validateInput, validateDates } = require('../src/utils/validateHackathon');
function demoRecords(now = new Date()) {
  const day = 86400000;
  return Array.from({ length: 10 }, (_, index) => {
    const offset = index < 3 ? -20 + index * 3 : 7 + index * 3;
    return {
      title: `Hackathon minh họa ${String(index + 1).padStart(2, '0')}`,
      organizer: 'Ban tổ chức minh họa', topic: ['Web', 'Education', 'Environment'][index % 3],
      format: ['online', 'offline', 'hybrid'][index % 3], location: index % 3 === 0 ? 'Trực tuyến' : 'Hà Nội (minh họa)',
      description: 'Dữ liệu minh họa cho bài tập HackathonHub; không phải sự kiện thật. Không đăng ký hoặc cung cấp thông tin cá nhân qua dữ liệu này.',
      registrationDeadline: new Date(now.getTime() + offset * day).toISOString(),
      startDate: new Date(now.getTime() + (offset + 2) * day).toISOString(),
      endDate: new Date(now.getTime() + (offset + 4) * day).toISOString(),
      registrationUrl: `https://example.org/hackathon-demo-${index + 1}`,
      sourceUrl: `https://example.org/hackathon-demo-${index + 1}/about`,
    };
  });
}
async function seedHackathons(now) {
  const createdIds = [];
  for (const record of demoRecords(now)) {
    // Re-running does not overwrite or restore an existing demo record.
    if (await Hackathon.exists({ sourceUrl: record.sourceUrl })) continue;
    const input = validateInput(record); validateDates(input);
    const created = await Hackathon.create(input); createdIds.push(created.id);
  }
  return createdIds;
}
if (require.main === module) {
  (async () => {
    try {
      await require('../src/config/db')(require('../src/config/env')().mongodbUri);
      const ids = await seedHackathons();
      console.log(`PASS demo seed: ${ids.length} records created; existing records unchanged.`);
    } catch { console.error('Demo seed failed. Check database configuration and permissions.'); process.exitCode = 1; }
    finally { await mongoose.disconnect(); }
  })();
}
module.exports = { demoRecords, seedHackathons };
