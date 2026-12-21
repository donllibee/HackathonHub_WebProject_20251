const crypto = require('node:crypto');
const { cleanText, validHttpUrl, parseDateValue, parseDateOnly, makeDateFields, fetchText, extractJsonLd } = require('./common');

const EVENTBRITE_URL = 'https://www.eventbrite.com/d/online/hackathon/';
const EXCLUDE_EVENT = /information session|info session|q&a|qa session|masterclass|training|cofounder|co-founder|roundtable|meetup|networking event|demo day|career fair|workshop/i;
const NON_HACKATHON_HINT = /hack|buildathon|makeathon/i;

function parseEventbriteDate(value, endOfDay = false) {
  if (typeof value !== 'string') return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return parseDateOnly(value, endOfDay);
  const date = parseDateValue(value);
  if (!date) return null;
  return endOfDay ? new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59)) : date;
}

function sourceIdFromUrl(url) {
  const match = /tickets-(\d+)/i.exec(url);
  if (match) return match[1].slice(0, 100);
  try {
    const slug = new URL(url).pathname.split('/').filter(Boolean).pop() || '';
    if (slug && slug.length <= 100) return slug;
    return crypto.createHash('sha1').update(slug || url).digest('hex');
  } catch { return crypto.createHash('sha1').update(url).digest('hex'); }
}

function eventbriteFormat(ev) {
  const mode = String(ev.eventAttendanceMode || '').toLowerCase();
  if (mode.includes('mixed')) return 'hybrid';
  if (mode.includes('online')) return 'online';
  if (mode.includes('offline')) return 'offline';
  if (ev.location?.['@type'] === 'VirtualLocation') return 'online';
  return 'offline';
}

function eventbriteLocation(ev, format) {
  if (format === 'online') return 'Online';
  const loc = ev.location;
  if (!loc || typeof loc !== 'object') return format === 'hybrid' ? 'Online' : 'Chưa công bố';
  if (loc['@type'] === 'VirtualLocation') return 'Online';
  const address = loc.address || {};
  const physical = [
    loc.name, address.streetAddress, address.addressLocality, address.addressRegion,
    typeof address.addressCountry === 'string' ? address.addressCountry : address.addressCountry?.name,
  ].map(part => cleanText(part, 100)).filter(Boolean).join(', ');
  if (format === 'hybrid') return physical ? `${physical} + Online` : 'Online';
  return physical || 'Chưa công bố';
}

function mapEventbriteEvent(ev, now = new Date()) {
  if (!ev || typeof ev !== 'object') return null;
  const title = cleanText(ev.name, 200);
  const descriptionText = cleanText(ev.description, 2000);
  const haystack = `${title} ${descriptionText}`;
  if (!title || !NON_HACKATHON_HINT.test(haystack) || EXCLUDE_EVENT.test(haystack)) return null;
  const url = validHttpUrl(ev.url);
  if (!url) return null;
  const start = parseEventbriteDate(ev.startDate, false);
  const end = parseEventbriteDate(ev.endDate, true) || start;
  if (!start || !end || end < start || end < now) return null;
  const format = eventbriteFormat(ev);
  const dateFields = makeDateFields(start, start, end);
  if (!dateFields) return null;
  const organizer = cleanText(ev.organizer?.name, 200) || 'Eventbrite';
  return {
    source: 'eventbrite',
    sourceId: sourceIdFromUrl(url),
    fields: {
      title,
      organizer,
      topic: 'Khác',
      location: eventbriteLocation(ev, format),
      description: 'Sự kiện được đồng bộ tự động từ Eventbrite.',
      format,
      ...dateFields,
      registrationUrl: url,
      sourceUrl: url,
    },
  };
}

module.exports = {
  name: 'eventbrite',
  mapEventbriteEvent,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const html = await fetchText(fetchImpl, EVENTBRITE_URL, { label: 'Eventbrite', timeoutMs });
    const lists = extractJsonLd(html).filter(value => value && value['@type'] === 'ItemList');
    if (!lists.length) throw new Error('Invalid Eventbrite response');
    const rawItems = [];
    const seen = new Set();
    for (const list of lists) {
      if (!Array.isArray(list.itemListElement)) continue;
      for (const entry of list.itemListElement) {
        const ev = entry?.item || entry;
        const key = ev?.url || ev?.name;
        if (!ev || !key || seen.has(key)) continue;
        seen.add(key);
        rawItems.push(ev);
      }
    }
    const items = rawItems.map(ev => mapEventbriteEvent(ev, now)).filter(Boolean);
    return { fetched: rawItems.length, items, skipped: rawItems.length - items.length };
  },
};
