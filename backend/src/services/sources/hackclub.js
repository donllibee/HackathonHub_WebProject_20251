const { cleanText, validHttpUrl, parseDateValue, makeDateFields, extractScriptJson, fetchText } = require('./common');

const HACK_CLUB_URL = 'https://hackathons.hackclub.com/';

function mapHackClubEvent(event, now = new Date()) {
  if (!event || typeof event !== 'object') return null;
  const sourceId = cleanText(event.id, 100);
  const title = cleanText(event.name, 200);
  if (!sourceId || !title) return null;
  const start = parseDateValue(event.start);
  const end = parseDateValue(event.end) || start;
  if (!start || !end || end < start || end < now) return null;
  const dates = makeDateFields(start, start, end);
  if (!dates) return null;
  const url = validHttpUrl(event.website);
  if (!url) return null;
  const format = event.hybrid ? 'hybrid' : event.virtual ? 'online' : 'offline';
  const place = [cleanText(event.city, 100), cleanText(event.state, 100), cleanText(event.country, 100)].filter(Boolean).join(', ');
  const location = format === 'online' ? 'Online' : place ? (format === 'hybrid' ? `${place} + Online` : place) : 'Chưa công bố';
  return {
    source: 'hackclub',
    sourceId,
    fields: {
      title,
      organizer: 'Hack Club',
      topic: 'Khác',
      location,
      description: 'Sự kiện được đồng bộ tự động từ Hack Club.',
      format,
      ...dates,
      registrationUrl: url,
      sourceUrl: url,
    },
  };
}

module.exports = {
  name: 'hackclub',
  mapHackClubEvent,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const html = await fetchText(fetchImpl, HACK_CLUB_URL, { label: 'Hack Club', timeoutMs });
    const data = extractScriptJson(html, /<script id=["']__NEXT_DATA__["'] type=["']application\/json["']>([\s\S]*?)<\/script>/, 'Hack Club');
    const events = data?.props?.pageProps?.events;
    if (!Array.isArray(events)) throw new Error('Invalid Hack Club response');
    const items = events.map(event => mapHackClubEvent(event, now)).filter(Boolean);
    return { fetched: events.length, items, skipped: events.length - items.length };
  },
};
