const { cleanText, validHttpUrl, parseDateValue, makeDateFields, fetchText, extractNextFlightText, extractBalancedJson } = require('./common');

const HACKQUEST_URL = 'https://www.hackquest.io/hackathons';

function extractHackathons(text) {
  const items = [];
  const seen = new Set();
  let position = 0;
  while ((position = text.indexOf('{"data":[', position)) !== -1) {
    const parsed = extractBalancedJson(text, position);
    if (parsed && Array.isArray(parsed.data)) {
      for (const item of parsed.data) {
        if (!item || typeof item !== 'object' || !item.alias || !item.timeline) continue;
        const key = item.id || item.alias;
        if (seen.has(key)) continue;
        seen.add(key);
        items.push(item);
      }
    }
    position += 9;
  }
  return items;
}

function mapHackquestItem(item, now = new Date()) {
  if (!item || typeof item !== 'object' || !item.alias) return null;
  if (item.status && item.status !== 'publish') return null;
  const title = cleanText(item.name, 200);
  const alias = cleanText(item.alias, 200);
  const sourceId = cleanText(item.id, 100) || alias.slice(0, 100);
  if (!title || !alias || !sourceId) return null;
  const timeline = item.timeline || {};
  const deadline = parseDateValue(timeline.registrationClose || timeline.registrationOpen || timeline.submissionClose);
  const start = parseDateValue(timeline.submissionOpen || timeline.registrationOpen || timeline.submissionClose);
  const end = parseDateValue(timeline.submissionClose || timeline.rewardTime || timeline.submissionOpen);
  if (!deadline && !start) return null;
  const dates = makeDateFields(deadline || start, start || deadline, end || start || deadline);
  if (!dates) return null;
  const endDate = new Date(dates.endDate);
  if (endDate < now) return null;
  const pageUrl = validHttpUrl(`https://www.hackquest.io/hackathons/${encodeURIComponent(alias)}`);
  if (!pageUrl) return null;
  const mode = String(item.info?.mode || '').toUpperCase();
  const format = mode === 'HYBRID' ? 'hybrid' : ['IN_PERSON', 'OFFLINE', 'IRL'].includes(mode) ? 'offline' : 'online';
  const intro = cleanText(item.info?.intro, 500);
  return {
    source: 'hackquest',
    sourceId,
    fields: {
      title,
      organizer: cleanText(item.info?.host, 200) || 'HackQuest',
      topic: cleanText(item.info?.teachStack?.[0], 100) || 'Web3',
      location: format === 'offline' ? 'Chưa công bố' : 'Online',
      description: intro || 'Sự kiện được đồng bộ tự động từ HackQuest.',
      format,
      ...dates,
      registrationUrl: pageUrl,
      sourceUrl: pageUrl,
    },
  };
}

module.exports = {
  name: 'hackquest',
  extractHackathons,
  mapHackquestItem,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const html = await fetchText(fetchImpl, HACKQUEST_URL, { label: 'HackQuest', timeoutMs });
    const text = extractNextFlightText(html);
    if (!text) throw new Error('Invalid HackQuest response');
    const rawItems = extractHackathons(text);
    const items = rawItems.map(item => mapHackquestItem(item, now)).filter(Boolean);
    return { fetched: rawItems.length, items, skipped: rawItems.length - items.length };
  },
};
