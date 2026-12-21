const { cleanText, validHttpUrl, parseDateValue, makeDateFields, extractNextFlightText, extractBalancedJson, fetchText, mapFormatFromText } = require('./common');

const ETHGLOBAL_URL = 'https://ethglobal.com/';

function ethglobalLocation(event, format) {
  if (format === 'online') return 'Online';
  const city = event.city && typeof event.city === 'object'
    ? [cleanText(event.city.name, 100), cleanText(event.city.country?.name, 100)].filter(Boolean).join(', ')
    : cleanText(event.city, 200);
  if (format === 'hybrid') return city ? `${city} + Online` : 'Online';
  return city || 'Chưa công bố';
}

function mapEthglobalEvent(event, now = new Date()) {
  if (!event || typeof event !== 'object' || event.type !== 'hackathon') return null;
  const sourceId = event.id !== undefined && event.id !== null ? String(event.id) : '';
  const title = cleanText(event.name, 200);
  const slug = cleanText(event.slug, 200);
  if (!sourceId || sourceId.length > 100 || !title || !slug) return null;
  const start = parseDateValue(event.startTime);
  const end = parseDateValue(event.endTime) || start;
  if (!start || !end || end < start || end < now) return null;
  const signup = parseDateValue(event.signupDeadline);
  const deadline = signup && signup <= start ? signup : start;
  const dates = makeDateFields(deadline, start, end);
  if (!dates) return null;
  const pageUrl = validHttpUrl(`https://ethglobal.com/events/${encodeURIComponent(slug)}`);
  if (!pageUrl) return null;
  const medium = String(event.medium || '').toLowerCase();
  const format = medium === 'hybrid' ? 'hybrid'
    : ['virtual', 'online'].includes(medium) ? 'online'
      : ['physical', 'in-person', 'offline'].includes(medium) ? 'offline'
        : mapFormatFromText(medium) || 'offline';
  return {
    source: 'ethglobal',
    sourceId,
    fields: {
      title,
      organizer: 'ETHGlobal',
      topic: 'Web3',
      location: ethglobalLocation(event, format),
      description: 'Sự kiện được đồng bộ tự động từ ETHGlobal.',
      format,
      ...dates,
      registrationUrl: pageUrl,
      sourceUrl: pageUrl,
    },
  };
}

module.exports = {
  name: 'ethglobal',
  mapEthglobalEvent,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const html = await fetchText(fetchImpl, ETHGLOBAL_URL, { label: 'ETHGlobal', timeoutMs });
    const text = extractNextFlightText(html);
    const marker = text.indexOf('{"events":[');
    if (!text || marker < 0) throw new Error('Invalid ETHGlobal response');
    const parsed = extractBalancedJson(text, marker);
    if (!parsed || !Array.isArray(parsed.events)) throw new Error('Invalid ETHGlobal response');
    const items = parsed.events.map(event => mapEthglobalEvent(event, now)).filter(Boolean);
    return { fetched: parsed.events.length, items, skipped: parsed.events.length - items.length };
  },
};
