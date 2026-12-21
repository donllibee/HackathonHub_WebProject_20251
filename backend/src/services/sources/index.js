// Order matters: primary platforms run before curated directories so that
// cross-source duplicate checks keep the most authoritative record.
const SOURCES = [
  require('./devpost'),
  require('./mlh'),
  require('./devfolio'),
  require('./hackclub'),
  require('./unstop'),
  require('./dorahacks'),
  require('./ethglobal'),
  require('./taikai'),
  require('./hackquest'),
  require('./allhackathons'),
  require('./eventbrite'),
  require('./hack2skill'),
  require('./hackhq'),
];

module.exports = { SOURCES };
