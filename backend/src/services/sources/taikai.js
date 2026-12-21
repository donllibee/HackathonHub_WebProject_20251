const crypto = require('node:crypto');
const { cleanText, validHttpUrl, parseDateValue, makeDateFields, fetchText, extractJsonLd, mapLimit } = require('./common');

const TAIKAI_LIST_URL = 'https://taikai.network/en/hackathons';
const TAIKAI_DETAIL_CONCURRENCY = 4;

function extractActiveLinks(html) {
  const links = [];
  const seen = new Set();
  const anchorRegex = /<a\b[^>]*href=["']([^"']*hackathons\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRegex.exec(html))) {
    if (!match[2].includes('data-ended="false"')) continue;
    const link = validHttpUrl(new URL(match[1], 'https://taikai.network').toString());
    if (!link || seen.has(link)) continue;
    seen.add(link);
    links.push(link);
    if (links.length >= 20) break;
  }
  return links;
}

function sourceIdFromUrl(value) {
  try {
    const parts = new URL(value).pathname.split('/').filter(Boolean).filter(part => part !== 'en');
    const withoutOverview = parts[parts.length - 1] === 'overview' ? parts.slice(0, -1) : parts;
    const hackathonIndex = withoutOverview.indexOf('hackathons');
    const candidate = hackathonIndex > 0 && withoutOverview[hackathonIndex + 1]
      ? `${withoutOverview[hackathonIndex - 1]}/${withoutOverview[hackathonIndex + 1]}`
      : withoutOverview.slice(-2).join('/');
    if (candidate && candidate.length <= 100) return candidate;
    return crypto.createHash('sha1').update(candidate || value).digest('hex');
  } catch {
    return crypto.createHash('sha1').update(String(value || '')).digest('hex');
  }
}

function mapTaikaiEvent(ev, pageUrl, now = new Date()) {
  if (!ev || typeof ev !== 'object') return null;
  const title = cleanText(ev.name, 200);
  const start = parseDateValue(ev.startDate);
  const end = parseDateValue(ev.endDate) || start;
  if (!title || !start || !end || end < start || end < now) return null;
  const dates = makeDateFields(start, start, end);
  if (!dates) return null;
  const url = validHttpUrl(pageUrl);
  if (!url) return null;
  const mode = String(ev.eventAttendanceMode || '').toLowerCase();
  const format = mode.includes('online') ? 'online' : mode.includes('mixed') ? 'hybrid' : 'offline';
  let location = format === 'online' ? 'Online' : format === 'hybrid' ? 'Online' : 'Chưa công bố';
  const rawLocation = ev.location;
  if (format !== 'online' && rawLocation) {
    if (typeof rawLocation === 'string') location = cleanText(rawLocation, 200) || location;
    else if (typeof rawLocation === 'object') {
      const address = rawLocation.address;
      const parts = [];
      if (typeof address === 'string') parts.push(address);
      else if (address && typeof address === 'object') parts.push(address.streetAddress, address.addressLocality, address.addressRegion, address.addressCountry);
      parts.push(rawLocation.name);
      const text = parts.map(part => cleanText(part, 100)).filter(Boolean).join(', ');
      if (text) location = text.slice(0, 200);
    }
  }
  return {
    source: 'taikai',
    sourceId: sourceIdFromUrl(pageUrl),
    fields: {
      title,
      organizer: cleanText(ev.organizer?.name, 200) || 'TAIKAI',
      topic: 'Khác',
      location,
      description: 'Sự kiện được đồng bộ tự động từ TAIKAI.',
      format,
      ...dates,
      registrationUrl: url,
      sourceUrl: url,
    },
  };
}

async function fetchTaikaiDetail(link, { fetchImpl, timeoutMs, now }) {
  const base = link.replace(/\/+$/, '');
  const fetchUrl = base.endsWith('/overview') ? base : `${base}/overview`;
  const html = await fetchText(fetchImpl, fetchUrl, { label: 'TAIKAI', timeoutMs });
  const events = extractJsonLd(html).filter(value => value && value['@type'] === 'Event');
  if (!events.length) return null;
  return mapTaikaiEvent(events[0], link, now);
}

module.exports = {
  name: 'taikai',
  extractActiveLinks,
  mapTaikaiEvent,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const html = await fetchText(fetchImpl, TAIKAI_LIST_URL, { label: 'TAIKAI', timeoutMs });
    if (!/<html[\s>]/i.test(html)) throw new Error('Invalid TAIKAI response');
    const links = extractActiveLinks(html);
    const results = await mapLimit(links, TAIKAI_DETAIL_CONCURRENCY, link => fetchTaikaiDetail(link, { fetchImpl, timeoutMs, now }));
    const items = results.filter(result => result.ok && result.value).map(result => result.value);
    return { fetched: links.length, items, skipped: links.length - items.length };
  },
};
