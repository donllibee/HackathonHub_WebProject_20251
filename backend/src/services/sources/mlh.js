const { cleanText, validHttpUrl, parseDateValue, makeDateFields, extractScriptJson, fetchText } = require('./common');

const MLH_EVENTS_URL = 'https://www.mlh.com/events';

function mapMlhEvent(event) {
  if (!event || typeof event !== 'object') return null;
  const sourceId = cleanText(event.id, 100);
  const title = cleanText(event.name, 200);
  if (!sourceId || !title) return null;
  const start = parseDateValue(event.startsAt);
  const end = parseDateValue(event.endsAt) || start;
  const dates = makeDateFields(start, start, end);
  if (!dates) return null;
  const location = cleanText(event.location, 200) || 'Chưa công bố';
  const format = event.formatType === 'hybrid' ? 'hybrid'
    : ['virtual', 'online'].includes(event.formatType) ? 'online'
      : ['physical', 'in-person', 'offline'].includes(event.formatType) ? 'offline'
        : (() => {
          const text = `${event.formatLabel || ''} ${location}`.toLowerCase();
          if (text.includes('hybrid')) return 'hybrid';
          if (text.includes('virtual') || text.includes('online')) return 'online';
          return 'offline';
        })();
  const mlhPath = typeof event.url === 'string' && event.url.startsWith('/') ? `https://www.mlh.com${event.url}` : '';
  const pageUrl = validHttpUrl(mlhPath) || validHttpUrl(event.websiteUrl);
  if (!pageUrl) return null;
  const focus = Array.isArray(event.customFields?.hackathon_focus) ? event.customFields.hackathon_focus : [];
  return {
    source: 'mlh',
    sourceId,
    fields: {
      title,
      organizer: cleanText(event.organizationName, 200) || 'Major League Hacking',
      topic: cleanText(focus[0], 100) || 'Khác',
      location,
      description: 'Sự kiện được đồng bộ tự động từ Major League Hacking.',
      format,
      ...dates,
      registrationUrl: pageUrl,
      sourceUrl: pageUrl,
    },
  };
}

module.exports = {
  name: 'mlh',
  mapMlhEvent,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const html = await fetchText(fetchImpl, MLH_EVENTS_URL, { label: 'MLH', timeoutMs });
    const data = extractScriptJson(html, /<script[^>]*data-page=["']app["'][^>]*>([\s\S]*?)<\/script>/, 'MLH');
    const events = data?.props?.upcomingEvents;
    if (!Array.isArray(events)) throw new Error('Invalid MLH response');
    const items = [];
    for (const event of events) {
      const mapped = mapMlhEvent(event);
      if (!mapped) continue;
      const end = new Date(mapped.fields.endDate);
      if (end < now) continue;
      items.push(mapped);
    }
    return { fetched: events.length, items, skipped: events.length - items.length };
  },
};
