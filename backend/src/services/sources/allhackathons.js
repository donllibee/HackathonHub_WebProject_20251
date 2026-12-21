const crypto = require('node:crypto');
const { cleanText, validHttpUrl, makeDateFields, parseNamedDateRange, fetchText, mapFormatFromText } = require('./common');

const ALL_HACKATHONS_URL = 'https://allhackathons.com/hackathons/';

function parseCards(html) {
  return html.split(/(?=<div class="row align-items-center bg-white)/i).slice(1);
}

function sourceIdFromHref(href) {
  const match = /^\/hackathon\/([^/?#]+)/.exec(href);
  const candidate = match ? match[1] : '';
  if (candidate && candidate.length <= 100) return candidate;
  return crypto.createHash('sha1').update(href).digest('hex');
}

function mapCard(chunk, now = new Date()) {
  const titleMatch = /<a\s+href="(\/hackathon\/[^"]+)"\s+class="h5[^"]*">([\s\S]*?)<\/a>/i.exec(chunk);
  if (!titleMatch) return null;
  const href = titleMatch[1];
  const title = cleanText(titleMatch[2], 200);
  const badge = cleanText(/<span class="badge[^"]*">([\s\S]*?)<\/span>/i.exec(chunk)?.[1], 50);
  const format = mapFormatFromText(badge) || 'offline';
  const dateText = cleanText(/<p>\s*([^<]+?)\s*<\/p>/i.exec(chunk)?.[1], 100);
  const range = parseNamedDateRange(dateText);
  if (!title || !range || range.end < now) return null;
  const status = cleanText(/<div>\s*([^<]+?)\s*<\/div>/i.exec(chunk)?.[1], 50);
  if (/ended/i.test(status)) return null;
  const pageUrl = validHttpUrl(`https://allhackathons.com${href}`);
  if (!pageUrl) return null;
  const footer = /<div class="font-size-sm[^"]*">([\s\S]*?)<\/div>/i.exec(chunk)?.[1];
  const rightColumn = footer || (chunk.split(/Read more/i).pop() || '').slice(0, 600);
  const parts = cleanText(rightColumn, 500).split('·').map(part => part.trim()).filter(Boolean);
  let location = parts.pop() || '';
  if (format === 'online') location = 'Online';
  else if (!location || /^online$/i.test(location)) location = 'Chưa công bố';
  const topic = parts.length ? cleanText(parts[0], 100) : 'Khác';
  const dates = makeDateFields(range.start, range.start, range.end);
  if (!dates) return null;
  return {
    source: 'allhackathons',
    sourceId: sourceIdFromHref(href),
    fields: {
      title,
      organizer: 'All Hackathons',
      topic: topic || 'Khác',
      location,
      description: 'Sự kiện được đồng bộ tự động từ All Hackathons.',
      format,
      ...dates,
      registrationUrl: pageUrl,
      sourceUrl: pageUrl,
    },
  };
}

module.exports = {
  name: 'allhackathons',
  mapCard,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const html = await fetchText(fetchImpl, ALL_HACKATHONS_URL, { label: 'All Hackathons', timeoutMs });
    if (!/<html[\s>]/i.test(html)) throw new Error('Invalid All Hackathons response');
    const cards = parseCards(html);
    const items = cards.map(chunk => mapCard(chunk, now)).filter(Boolean);
    return { fetched: cards.length, items, skipped: cards.length - items.length };
  },
};
