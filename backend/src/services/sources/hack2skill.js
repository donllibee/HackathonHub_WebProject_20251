const { cleanText, validHttpUrl, parseDateValue, makeDateFields, fetchJson, mapFormatFromText } = require('./common');

const HACK2SKILL_API_URL = 'https://hack2skill.com/api/v1/innovator/public/event/list?page=1&records=100';

function mapHack2skillEvent(event, now = new Date()) {
  if (!event || typeof event !== 'object' || event.status !== 'APPROVED') return null;
  const sourceId = cleanText(event._id, 100) || cleanText(event.eventUrl, 100);
  const title = cleanText(event.title, 200);
  const slug = cleanText(event.eventUrl, 200);
  if (!sourceId || !title || !slug) return null;
  const deadline = parseDateValue(event.registrationEnd);
  if (!deadline || deadline < now) return null;
  const dates = makeDateFields(deadline, deadline, deadline);
  if (!dates) return null;
  const pageUrl = validHttpUrl(`https://hack2skill.com/event/${encodeURIComponent(slug)}/`);
  if (!pageUrl) return null;
  const mode = cleanText(event.tags?.mode?.value, 50);
  const format = mapFormatFromText(mode) || 'offline';
  const regions = Array.isArray(event.tags?.region?.value)
    ? event.tags.region.value.map(value => cleanText(value, 100)).filter(Boolean)
    : [];
  const location = format === 'online' ? 'Online' : format === 'hybrid' ? (regions.length ? `${regions.join(', ')} + Online` : 'Online') : (regions.join(', ') || 'Chưa công bố');
  return {
    source: 'hack2skill',
    sourceId,
    fields: {
      title,
      organizer: 'Hack2skill',
      topic: 'Khác',
      location,
      description: 'Sự kiện được đồng bộ tự động từ Hack2skill.',
      format,
      ...dates,
      registrationUrl: pageUrl,
      sourceUrl: pageUrl,
    },
  };
}

module.exports = {
  name: 'hack2skill',
  mapHack2skillEvent,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const payload = await fetchJson(fetchImpl, HACK2SKILL_API_URL, { label: 'Hack2skill', timeoutMs, accept: 'application/json' });
    if (!payload?.success || !payload.data || !Array.isArray(payload.data.flagshipEvents) || !Array.isArray(payload.data.communityEvents)) {
      throw new Error('Invalid Hack2skill response');
    }
    const rawItems = [...payload.data.flagshipEvents, ...payload.data.communityEvents];
    const items = rawItems.map(event => mapHack2skillEvent(event, now)).filter(Boolean);
    return { fetched: rawItems.length, items, skipped: rawItems.length - items.length };
  },
};
