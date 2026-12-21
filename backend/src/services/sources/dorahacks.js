const crypto = require('node:crypto');
const { cleanText, validHttpUrl, parseDateValue, makeDateFields, fetchText, extractJsonLd, mapLimit } = require('./common');

const DORA_FEED_URL = 'https://dorahacks.io/hackathon/feed.xml';
const DORA_DETAIL_CONCURRENCY = 4;

function cdataOrText(value) {
  if (typeof value !== 'string') return '';
  const cdata = /<!\[CDATA\[([\s\S]*?)\]\]>/.exec(value);
  return cdata ? cdata[1] : value;
}

function xmlValue(block, tag) {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = regex.exec(block);
  return match ? cdataOrText(match[1]).trim() : '';
}

function xmlValues(block, tag) {
  const values = [];
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  let match;
  while ((match = regex.exec(block))) values.push(cleanText(cdataOrText(match[1]), 100));
  return values.filter(Boolean);
}

function sourceIdFromLink(link) {
  try {
    const parts = new URL(link).pathname.split('/').filter(Boolean);
    const candidate = parts[parts.length - 1] || '';
    if (candidate && candidate.length <= 100) return candidate;
  } catch { /* fall through */ }
  return crypto.createHash('sha1').update(String(link || '')).digest('hex');
}

function doraFormat(ev) {
  const mode = String(ev?.eventAttendanceMode || '').toLowerCase();
  if (mode.includes('online')) return 'online';
  if (mode.includes('mixed')) return 'hybrid';
  if (mode.includes('offline')) return 'offline';
  const text = String(ev?.location || '');
  if (/online/i.test(text) && /in.?person|on.?site|hybrid/i.test(text)) return 'hybrid';
  return /online/i.test(text) ? 'online' : 'offline';
}

function doraLocation(ev, format) {
  if (format === 'online') return 'Online';
  const loc = ev?.location;
  if (typeof loc === 'string') return cleanText(loc, 200) || (format === 'hybrid' ? 'Online' : 'Chưa công bố');
  if (loc && typeof loc === 'object') {
    const address = loc.address;
    if (typeof address === 'string' && address.trim()) return cleanText(address, 200);
    const parts = [];
    if (address && typeof address === 'object') {
      parts.push(address.streetAddress, address.addressLocality, address.addressRegion, address.addressCountry);
    }
    parts.push(loc.name);
    const text = parts.map(part => cleanText(part, 100)).filter(Boolean).join(', ');
    if (text) return text.slice(0, 200);
  }
  return format === 'hybrid' ? 'Online' : 'Chưa công bố';
}

function mapDoraDetail(ev, feedMeta, now = new Date()) {
  if (!ev || typeof ev !== 'object') return null;
  const title = cleanText(ev.name || feedMeta.title, 200);
  const start = parseDateValue(ev.startDate);
  const end = parseDateValue(ev.endDate) || start;
  if (!title || !start || !end || end < start || end < now) return null;
  const dates = makeDateFields(start, start, end);
  if (!dates) return null;
  const url = validHttpUrl(ev.url) || validHttpUrl(feedMeta.link);
  if (!url) return null;
  const format = doraFormat(ev);
  const organizer = cleanText(ev.organizer?.name, 200) || feedMeta.organizer || 'DoraHacks';
  return {
    source: 'dorahacks',
    sourceId: sourceIdFromLink(feedMeta.link || url),
    fields: {
      title,
      organizer,
      topic: feedMeta.tags[0] || 'Khác',
      location: doraLocation(ev, format),
      description: 'Sự kiện được đồng bộ tự động từ DoraHacks.',
      format,
      ...dates,
      registrationUrl: url,
      sourceUrl: url,
    },
  };
}

function isNonHackathon(title) {
  return /\b(micro\s*grants?|grants?|bounties|bounty)\b/i.test(title) && !/\b(hackathon|buildathon|hackathon|jam)\b/i.test(title);
}

async function mapDoraItem(item, { fetchImpl, timeoutMs, now }) {
  if (isNonHackathon(item.title)) return null;
  const html = await fetchText(fetchImpl, item.link, { label: 'DoraHacks', timeoutMs });
  const events = extractJsonLd(html).filter(value => value && value['@type'] === 'Event');
  if (!events.length) return null;
  return mapDoraDetail(events[0], item.feedMeta, now);
}

module.exports = {
  name: 'dorahacks',
  mapDoraDetail,
  isNonHackathon,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const xml = await fetchText(fetchImpl, DORA_FEED_URL, { label: 'DoraHacks', timeoutMs });
    if (!/<rss[\s>]/i.test(xml) || !/<channel[\s>]/i.test(xml)) throw new Error('Invalid DoraHacks response');
    const blocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map(match => match[1]);
    const feedItems = blocks.map(block => ({
      title: cleanText(xmlValue(block, 'title'), 200),
      link: validHttpUrl(xmlValue(block, 'link')),
      feedMeta: {
        title: cleanText(xmlValue(block, 'title'), 200),
        link: xmlValue(block, 'link'),
        tags: xmlValues(block, 'dh:tag'),
        organizer: xmlValues(block, 'dh:organizer')[0] || '',
      },
    })).filter(item => item.link && item.title);
    const results = await mapLimit(feedItems, DORA_DETAIL_CONCURRENCY, item => mapDoraItem(item, { fetchImpl, timeoutMs, now }));
    const items = results.filter(result => result.ok && result.value).map(result => result.value);
    return { fetched: feedItems.length, items, skipped: feedItems.length - items.length };
  },
};
