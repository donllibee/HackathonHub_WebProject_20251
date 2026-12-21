const { cleanText, validHttpUrl, parseDateOnly, makeDateFields, fetchJson, mapFormatFromText } = require('./common');

const HACKHQ_LISTINGS_URL = 'https://raw.githubusercontent.com/Hack-HQ/hackhq/main/.github/scripts/listings.json';

function hackhqFormat(value) {
  const text = String(value || '').toLowerCase();
  if (text.includes('hybrid')) return 'hybrid';
  if (text.includes('virtual') || text.includes('online')) return 'online';
  if (text.includes('in-person') || text.includes('in person') || text.includes('offline')) return 'offline';
  return mapFormatFromText(text) || 'offline';
}

function mapHackhqListing(entry, now = new Date()) {
  if (!entry || typeof entry !== 'object') return null;
  if (entry.active !== true || entry.is_visible === false) return null;
  if (!['open', 'opens_soon'].includes(String(entry.state || ''))) return null;
  const sourceId = cleanText(entry.id, 100);
  const title = cleanText(entry.title || entry.company_name, 200);
  if (!sourceId || !title) return null;
  let start = parseDateOnly(entry.startDate, false);
  let end = parseDateOnly(entry.endDate, true);
  if (!start && end) start = parseDateOnly(entry.endDate, false);
  if (!start) return null;
  if (!end || end < start) end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate(), 23, 59, 59));
  if (end < now) return null;
  const dates = makeDateFields(start, start, end);
  if (!dates) return null;
  const url = validHttpUrl(entry.url);
  if (!url) return null;
  const format = hackhqFormat(entry.format);
  const locations = Array.isArray(entry.locations) ? entry.locations.map(value => cleanText(value, 100)).filter(Boolean) : [];
  const physical = locations.filter(value => !/^online$/i.test(value)).join(', ');
  let location;
  if (format === 'online') location = 'Online';
  else if (format === 'hybrid') location = physical ? `${physical} + Online` : (locations.length ? locations.join(', ') : 'Online');
  else location = physical || locations.join(', ') || 'Chưa công bố';
  const prize = cleanText(entry.prize, 200);
  const description = prize ? `Giải thưởng: ${prize}.` : 'Sự kiện được đồng bộ tự động từ HackHQ.';
  return {
    source: 'hackhq',
    sourceId,
    fields: {
      title,
      organizer: cleanText(entry.company_name, 200) || 'HackHQ',
      topic: 'Khác',
      location,
      description,
      format,
      ...dates,
      registrationUrl: url,
      sourceUrl: url,
    },
  };
}

module.exports = {
  name: 'hackhq',
  mapHackhqListing,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const payload = await fetchJson(fetchImpl, HACKHQ_LISTINGS_URL, { label: 'HackHQ', timeoutMs, accept: 'application/json' });
    if (!Array.isArray(payload)) throw new Error('Invalid HackHQ response');
    const items = payload.map(entry => mapHackhqListing(entry, now)).filter(Boolean);
    return { fetched: payload.length, items, skipped: payload.length - items.length };
  },
};
