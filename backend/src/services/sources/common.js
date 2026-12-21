const BROWSER_USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 HackathonHub/1.0';
const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (match, code) => {
      try { return String.fromCodePoint(Number(code)); } catch { return match; }
    })
    .replace(/&#x([0-9a-f]+);/gi, (match, code) => {
      try { return String.fromCodePoint(parseInt(code, 16)); } catch { return match; }
    });
}

function cleanText(value, max = 200) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  const text = decodeEntities(String(value).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  return text.length > max ? text.slice(0, max).trim() : text;
}

function validHttpUrl(value) {
  if (typeof value !== 'string') return '';
  const raw = value.trim();
  if (!raw || raw.length > 2048) return '';
  try {
    const parsed = new URL(raw);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) return '';
    const normalized = parsed.toString();
    return normalized.length <= 2048 ? normalized : '';
  } catch { return ''; }
}

function parseDateValue(value) {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value : null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const date = new Date(value < 1e12 ? value * 1000 : value);
    return Number.isFinite(date.getTime()) ? date : null;
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value.trim());
  return Number.isFinite(date.getTime()) ? date : null;
}

function utcDay(year, monthIndex, day, endOfDay = false) {
  if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || !Number.isInteger(day)) return null;
  const date = endOfDay
    ? new Date(Date.UTC(year, monthIndex, day, 23, 59, 59))
    : new Date(Date.UTC(year, monthIndex, day, 0, 0, 0));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== monthIndex || date.getUTCDate() !== day) return null;
  return date;
}

function parseDateOnly(value, endOfDay = false) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  return utcDay(Number(match[1]), Number(match[2]) - 1, Number(match[3]), endOfDay);
}

function parseNamedDateRange(value) {
  if (typeof value !== 'string') return null;
  const month = '([A-Za-z]+)\\.?';
  const match = new RegExp(`^\\s*${month}\\s+(\\d{1,2}),\\s*(\\d{4})\\s*[-–]\\s*${month}\\s+(\\d{1,2}),\\s*(\\d{4})\\s*$`).exec(value);
  if (!match) return null;
  const startMonth = MONTHS[match[1].slice(0, 3).toLowerCase()];
  const endMonth = MONTHS[match[4].slice(0, 3).toLowerCase()];
  if (startMonth === undefined || endMonth === undefined) return null;
  const start = utcDay(Number(match[3]), startMonth, Number(match[2]));
  const end = utcDay(Number(match[6]), endMonth, Number(match[5]), true);
  if (!start || !end || end < start) return null;
  return { start, end };
}

function normalizeTitle(value) {
  return cleanText(value, 200)
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 200);
}

function makeDateFields(deadline, start, end) {
  if (!start) return null;
  let startDate = start;
  let registrationDeadline = deadline || start;
  if (registrationDeadline > startDate) startDate = registrationDeadline;
  let endDate = end || startDate;
  if (endDate < startDate) endDate = startDate;
  return {
    registrationDeadline: registrationDeadline.toISOString(),
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  };
}

function mapFormatFromText(value) {
  const text = String(value || '').toLowerCase();
  if (text.includes('hybrid') || text.includes('mixed')) return 'hybrid';
  if (text.includes('virtual') || text.includes('online')) return 'online';
  if (text.includes('in-person') || text.includes('in person') || text.includes('physical') || text.includes('offline')) return 'offline';
  return '';
}

function requestHeaders(accept = 'text/html,application/xhtml+xml') {
  return { Accept: accept, 'User-Agent': BROWSER_USER_AGENT };
}

async function fetchWithRetry(fetchImpl, url, options, parse, label) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    let response;
    try {
      response = await fetchImpl(url, options);
    } catch {
      lastError = new Error(`${label} request failed`);
      if (attempt === 0) { await new Promise(resolve => setTimeout(resolve, 250)); continue; }
      throw lastError;
    }
    if (!response || !response.ok) {
      lastError = new Error(`${label} request failed`);
      if (attempt === 0 && (!response || response.status >= 500)) { await new Promise(resolve => setTimeout(resolve, 250)); continue; }
      throw lastError;
    }
    try { return await parse(response); }
    catch {
      lastError = new Error(`Invalid ${label} response`);
      if (attempt === 0) { await new Promise(resolve => setTimeout(resolve, 250)); continue; }
      throw lastError;
    }
  }
  throw lastError;
}

async function fetchText(fetchImpl, url, { label, timeoutMs = 15000, accept } = {}) {
  return fetchWithRetry(
    fetchImpl, url,
    { headers: requestHeaders(accept), signal: AbortSignal.timeout(timeoutMs), redirect: 'follow' },
    response => response.text(), label,
  );
}

async function fetchJson(fetchImpl, url, { label, timeoutMs = 15000, accept } = {}) {
  return fetchWithRetry(
    fetchImpl, url,
    { headers: requestHeaders(accept), signal: AbortSignal.timeout(timeoutMs), redirect: 'follow' },
    response => response.json(), label,
  );
}

function extractScriptJson(html, scriptRegex, label) {
  const match = scriptRegex.exec(html);
  if (!match) throw new Error(`Invalid ${label} response`);
  try { return JSON.parse(match[1]); } catch { throw new Error(`Invalid ${label} response`); }
}

function extractJsonLd(html) {
  const values = [];
  const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html))) {
    let parsed;
    try { parsed = JSON.parse(match[1]); } catch { continue; }
    if (Array.isArray(parsed)) values.push(...parsed);
    else if (parsed && Array.isArray(parsed['@graph'])) values.push(...parsed['@graph']);
    else if (parsed) values.push(parsed);
  }
  return values;
}

function extractNextFlightText(html) {
  const decoded = [];
  const regex = /self\.__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)/gs;
  let match;
  while ((match = regex.exec(html))) {
    try { decoded.push(JSON.parse(`"${match[1]}"`)); } catch { /* ignore malformed chunks */ }
  }
  return decoded.join('');
}

function extractBalancedJson(text, startIndex) {
  if (startIndex < 0 || startIndex >= text.length) return null;
  const open = text[startIndex];
  if (open !== '{' && open !== '[') return null;
  const close = open === '{' ? '}' : ']';
  let depth = 0; let inString = false; let escaped = false;
  for (let index = startIndex; index < text.length; index++) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === open) depth++;
    else if (char === close) {
      depth--;
      if (depth === 0) {
        try { return JSON.parse(text.slice(startIndex, index + 1)); } catch { return null; }
      }
    }
  }
  return null;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      try { results[index] = { ok: true, value: await fn(items[index], index) }; }
      catch (error) { results[index] = { ok: false, error }; }
    }
  }
  const workers = Array.from({ length: Math.min(Math.max(limit, 1), items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

module.exports = {
  BROWSER_USER_AGENT, MONTHS, cleanText, validHttpUrl, parseDateValue, utcDay, parseDateOnly,
  parseNamedDateRange, normalizeTitle, makeDateFields, mapFormatFromText, fetchText, fetchJson,
  extractScriptJson, extractJsonLd, extractNextFlightText, extractBalancedJson, mapLimit,
};
