const { cleanText, validHttpUrl, parseDateValue, makeDateFields, extractScriptJson, fetchText } = require('./common');

const DEVFOLIO_EXPLORE_URL = 'https://devfolio.co/explore';

function mapDevfolioHackathon(raw, now = new Date()) {
  if (!raw || typeof raw !== 'object') return null;
  const sourceId = cleanText(raw.uuid, 100) || cleanText(raw.slug, 100);
  const title = cleanText(raw.name, 200);
  const slug = cleanText(raw.slug, 200);
  if (!sourceId || !title || !slug) return null;
  const start = parseDateValue(raw.starts_at);
  const end = parseDateValue(raw.ends_at) || start;
  if (!start || !end || end < start || end < now) return null;
  const regEnd = parseDateValue(raw.settings?.reg_ends_at);
  const deadline = regEnd && regEnd <= start ? regEnd : start;
  const dates = makeDateFields(deadline, start, end);
  if (!dates) return null;
  const pageUrl = validHttpUrl(`https://devfolio.co/hackathons/${encodeURIComponent(slug)}`);
  if (!pageUrl) return null;
  const applyUrl = validHttpUrl(raw.settings?.external_apply_url);
  const themes = Array.isArray(raw.themes)
    ? raw.themes.map(theme => cleanText(theme?.theme?.name, 100)).filter(Boolean)
    : [];
  const online = raw.is_online === true;
  return {
    source: 'devfolio',
    sourceId,
    fields: {
      title,
      organizer: 'Devfolio',
      topic: themes[0] || 'Khác',
      location: online ? 'Online' : 'Chưa công bố',
      description: 'Sự kiện được đồng bộ tự động từ Devfolio.',
      format: online ? 'online' : 'offline',
      ...dates,
      registrationUrl: applyUrl || pageUrl,
      sourceUrl: pageUrl,
    },
  };
}

module.exports = {
  name: 'devfolio',
  mapDevfolioHackathon,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date() } = {}) {
    const html = await fetchText(fetchImpl, DEVFOLIO_EXPLORE_URL, { label: 'Devfolio', timeoutMs });
    const data = extractScriptJson(html, /<script id=["']__NEXT_DATA__["'] type=["']application\/json["']>([\s\S]*?)<\/script>/, 'Devfolio');
    const queries = data?.props?.pageProps?.dehydratedState?.queries;
    if (!Array.isArray(queries)) throw new Error('Invalid Devfolio response');
    const rawItems = [];
    const seen = new Set();
    for (const query of queries) {
      const result = query?.state?.data;
      if (!result || typeof result !== 'object') continue;
      for (const key of ['open_hackathons', 'upcoming_hackathons']) {
        if (!Array.isArray(result[key])) continue;
        for (const item of result[key]) {
          const keyId = item?.uuid || item?.slug;
          if (!keyId || seen.has(keyId)) continue;
          seen.add(keyId);
          rawItems.push(item);
        }
      }
    }
    const items = rawItems.map(item => mapDevfolioHackathon(item, now)).filter(Boolean);
    return { fetched: rawItems.length, items, skipped: rawItems.length - items.length };
  },
};
