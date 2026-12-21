const { cleanText, validHttpUrl, parseDateValue, makeDateFields, fetchJson } = require('./common');

const UNSTOP_API_URL = 'https://unstop.com/api/public/opportunity/search-result';
const UNSTOP_PAGE_SIZE = 100;
const UNSTOP_MAX_PAGES = 1;

function unstopLocationAndFormat(item) {
  const region = String(item.region || '').toLowerCase();
  const format = ['online', 'offline', 'hybrid'].includes(region)
    ? region
    : region.includes('online') ? 'online' : region.includes('hybrid') ? 'hybrid' : 'offline';
  const address = item.address_with_country_logo || {};
  const street = cleanText(address.address, 100);
  const city = cleanText(address.city, 100);
  const state = cleanText(address.state, 100);
  const country = cleanText(address.country?.name, 100);
  const parts = [];
  if (street) parts.push(street);
  if (city && !street.toLowerCase().includes(city.toLowerCase())) parts.push(city);
  if (state) parts.push(state);
  if (country) parts.push(country);
  const physical = parts.join(', ');
  if (format === 'online') return { format, location: 'Online' };
  if (format === 'hybrid') return { format, location: physical ? `${physical} + Online` : 'Online' };
  return { format, location: physical || 'Chưa công bố' };
}

function mapUnstopHackathon(item, now = new Date()) {
  if (!item || typeof item !== 'object') return null;
  if (![true, 1, '1'].includes(item.regn_open)) return null;
  if (item.visibility && item.visibility !== 'public') return null;
  if (item.status && item.status !== 'LIVE') return null;
  const sourceId = item.id !== undefined && item.id !== null ? String(item.id) : '';
  const title = cleanText(item.title, 200);
  if (!sourceId || sourceId.length > 100 || !title) return null;
  const reg = item.regnRequirements || {};
  const deadline = parseDateValue(reg.end_regn_dt || item.end_date);
  const eventEnd = parseDateValue(item.end_date);
  if (!deadline || deadline < now) return null;
  const dates = makeDateFields(deadline, deadline, eventEnd && eventEnd >= deadline ? eventEnd : deadline);
  if (!dates) return null;
  const pageUrl = validHttpUrl(item.seo_url)
    || validHttpUrl(item.public_url ? `https://unstop.com/${item.public_url.replace(/^\/+/, '')}` : '');
  if (!pageUrl) return null;
  const { format, location } = unstopLocationAndFormat(item);
  return {
    source: 'unstop',
    sourceId,
    fields: {
      title,
      organizer: cleanText(item.organisation?.name, 200) || 'Unstop',
      topic: 'Khác',
      location,
      description: 'Cuộc thi được đồng bộ tự động từ Unstop.',
      format,
      ...dates,
      registrationUrl: pageUrl,
      sourceUrl: pageUrl,
    },
  };
}

module.exports = {
  name: 'unstop',
  mapUnstopHackathon,
  async fetchCandidates({ fetchImpl = fetch, timeoutMs = 15000, now = new Date(), maxPages = UNSTOP_MAX_PAGES, pageSize = UNSTOP_PAGE_SIZE } = {}) {
    const size = Math.min(Math.max(Number(pageSize) || 1, 1), 100);
    const pages = Math.min(Math.max(Number(maxPages) || 1, 1), 10);
    const rawItems = [];
    for (let page = 1; page <= pages; page++) {
      const url = `${UNSTOP_API_URL}?opportunity=hackathons&per_page=${size}&page=${page}`;
      const payload = await fetchJson(fetchImpl, url, { label: 'Unstop', timeoutMs, accept: 'application/json' });
      const data = payload?.data;
      if (!data || !Array.isArray(data.data)) throw new Error('Invalid Unstop response');
      rawItems.push(...data.data);
      const lastPage = Number(data.last_page);
      if (!data.data.length || data.data.length < size || (Number.isFinite(lastPage) && page >= lastPage)) break;
    }
    const items = rawItems.map(item => mapUnstopHackathon(item, now)).filter(Boolean);
    return { fetched: rawItems.length, items, skipped: rawItems.length - items.length };
  },
};
