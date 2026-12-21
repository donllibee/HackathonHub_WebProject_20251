const Hackathon = require('../models/Hackathon');
const { validateInput, validateDates } = require('../utils/validateHackathon');

const DEVPOST_API_URL = 'https://devpost.com/api/hackathons';
const DEVPOST_STATUSES = ['open', 'upcoming'];
const DEVPOST_PAGE_SIZE = 40;
const DEVPOST_MAX_PAGES = 5;
const DEVPOST_TIMEOUT_MS = 15000;
const SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;
const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

function utcDay(year, monthName, day) {
  const month = MONTHS[String(monthName).slice(0, 3).toLowerCase()];
  if (month === undefined || !Number.isInteger(day) || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month, day, 0, 0, 0));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return date;
}

function endOfUtcDay(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59));
}

// Devpost's public list only exposes a text submission period, e.g.
// "Oct 27 - Dec 22, 2026" or "Nov 11, 2026 - Jan 11, 2027".
function parseSubmissionPeriod(text) {
  if (typeof text !== 'string') return null;
  const value = text.trim();
  if (!value || value.length > 100) return null;
  const month = '(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)';
  let match = new RegExp(`^${month}\\s+(\\d{1,2})(?:,\\s*(\\d{4}))?\\s*[-–]\\s*${month}\\s+(\\d{1,2}),\\s*(\\d{4})$`, 'i').exec(value);
  if (match) {
    const startYear = match[3] ? Number(match[3]) : Number(match[6]);
    const start = utcDay(startYear, match[1], Number(match[2]));
    const end = utcDay(Number(match[6]), match[4], Number(match[5]));
    if (!start || !end || end < start) return null;
    return { start, end: endOfUtcDay(end) };
  }
  match = new RegExp(`^${month}\\s+(\\d{1,2})\\s*[-–]\\s*(\\d{1,2}),\\s*(\\d{4})$`, 'i').exec(value);
  if (match) {
    const year = Number(match[4]);
    const start = utcDay(year, match[1], Number(match[2]));
    const end = utcDay(year, match[1], Number(match[3]));
    if (!start || !end || end < start) return null;
    return { start, end: endOfUtcDay(end) };
  }
  match = new RegExp(`^${month}\\s+(\\d{1,2}),\\s*(\\d{4})$`, 'i').exec(value);
  if (match) {
    const day = utcDay(Number(match[3]), match[1], Number(match[2]));
    if (!day) return null;
    return { start: day, end: endOfUtcDay(day) };
  }
  return null;
}

function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  const text = value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > max ? text.slice(0, max).trim() : text;
}

function devpostFormat(item, location) {
  const online = /online/i.test(location);
  const hasPhysical = location.replace(/online/ig, '').replace(/[\s+,/&|()-]/g, '').length > 0;
  if (online && hasPhysical) return 'hybrid';
  if (online || item?.displayed_location?.icon === 'globe') return 'online';
  return 'offline';
}

// Maps one Devpost API record to Hackathon API fields. Returns null when the
// record is not public or cannot be represented safely.
function mapDevpostHackathon(item) {
  if (!item || typeof item !== 'object' || item.invite_only === true) return null;
  const sourceId = typeof item.id === 'number' && Number.isFinite(item.id)
    ? String(item.id)
    : typeof item.id === 'string' ? item.id.trim() : '';
  if (!sourceId || sourceId.length > 100) return null;
  const title = cleanText(item.title, 200);
  if (!title) return null;
  let url;
  try {
    const parsed = new URL(typeof item.url === 'string' ? item.url.trim() : '');
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || parsed.toString().length > 2048) return null;
    url = parsed.toString();
  } catch { return null; }
  const period = parseSubmissionPeriod(item.submission_period_dates);
  if (!period) return null;
  const themes = Array.isArray(item.themes)
    ? item.themes.map(theme => cleanText(theme?.name, 100)).filter(Boolean)
    : [];
  const topic = cleanText(themes[0] || 'Khác', 100) || 'Khác';
  const location = cleanText(item.displayed_location?.location, 200) || 'Online';
  const organizer = cleanText(item.organization_name, 200) || 'Devpost';
  const format = devpostFormat(item, location);
  const periodText = cleanText(item.submission_period_dates, 100);
  const prize = cleanText(item.prize_amount, 200);
  const description = [
    `${title} được tổ chức bởi ${organizer} trên Devpost.`,
    themes.length ? `Chủ đề: ${themes.join(', ')}.` : '',
    `Thời gian nhận bài trên Devpost: ${periodText}.`,
    `Địa điểm: ${location}.`,
    prize ? `Giải thưởng: ${prize}.` : '',
    `Trang cuộc thi: ${url}`,
  ].filter(Boolean).join(' ').slice(0, 10000);
  // The Devpost API only gives a submission range, while Hackathon requires
  // registrationDeadline <= startDate <= endDate. The submission end is the
  // relevant deadline, so all three date fields map to that end-of-day UTC.
  const deadline = period.end.toISOString();
  return {
    source: 'devpost',
    sourceId,
    fields: {
      title,
      organizer,
      topic,
      location,
      description,
      format,
      registrationDeadline: deadline,
      startDate: deadline,
      endDate: deadline,
      registrationUrl: url,
      sourceUrl: url,
    },
  };
}

async function fetchDevpostHackathons({ fetchImpl = fetch, maxPages = DEVPOST_MAX_PAGES, pageSize = DEVPOST_PAGE_SIZE, timeoutMs = DEVPOST_TIMEOUT_MS } = {}) {
  const perPage = Math.min(Math.max(pageSize, 1), 40);
  const items = [];
  let total = Infinity;
  for (let page = 1; page <= maxPages; page++) {
    const query = DEVPOST_STATUSES.map(status => `status[]=${status}`).join('&');
    const url = `${DEVPOST_API_URL}?${query}&per_page=${perPage}&page=${page}`;
    const response = await fetchImpl(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'HackathonHub/1.0 (devpost-sync)' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response || !response.ok) throw new Error('Devpost request failed');
    let payload;
    try { payload = await response.json(); } catch { throw new Error('Invalid Devpost response'); }
    if (!payload || !Array.isArray(payload.hackathons)) throw new Error('Invalid Devpost response');
    items.push(...payload.hackathons);
    if (Number.isFinite(payload.meta?.total_count)) total = payload.meta.total_count;
    const reportedPerPage = Number.isFinite(payload.meta?.per_page) ? payload.meta.per_page : perPage;
    if (!payload.hackathons.length || items.length >= total || payload.hackathons.length < reportedPerPage) break;
  }
  return items;
}

async function syncDevpostHackathons({ HackathonModel = Hackathon, fetchImpl = fetch, maxPages = DEVPOST_MAX_PAGES, pageSize = DEVPOST_PAGE_SIZE, timeoutMs = DEVPOST_TIMEOUT_MS } = {}) {
  const rawItems = await fetchDevpostHackathons({ fetchImpl, maxPages, pageSize, timeoutMs });
  const summary = { source: 'devpost', fetched: rawItems.length, created: 0, updated: 0, skipped: 0, failed: 0 };
  const seen = new Set();
  for (const raw of rawItems) {
    const mapped = mapDevpostHackathon(raw);
    if (!mapped || seen.has(mapped.sourceId)) { summary.skipped++; continue; }
    seen.add(mapped.sourceId);
    let input;
    try { input = validateInput(mapped.fields); validateDates(input); }
    catch { summary.failed++; continue; }
    const doc = { ...input, source: mapped.source, sourceId: mapped.sourceId };
    try {
      const existing = await HackathonModel.findOne({
        $or: [{ source: mapped.source, sourceId: mapped.sourceId }, { sourceUrl: input.sourceUrl }],
      }).select('_id').lean();
      if (existing) {
        await HackathonModel.updateOne({ _id: existing._id }, { $set: doc }, { runValidators: true });
        summary.updated++;
        continue;
      }
      try { await HackathonModel.create(doc); summary.created++; }
      catch (error) {
        if (error?.code !== 11000) { summary.failed++; continue; }
        // A concurrent sync created the same unique (source, sourceId) row.
        const result = await HackathonModel.updateOne(
          { source: mapped.source, sourceId: mapped.sourceId },
          { $set: doc },
          { runValidators: true },
        );
        if (result?.matchedCount || result?.modifiedCount || result?.acknowledged) summary.updated++;
        else summary.failed++;
      }
    } catch { summary.failed++; }
  }
  return summary;
}

function startDevpostSyncScheduler({ run = syncDevpostHackathons, intervalMs = SYNC_INTERVAL_MS, initial = true, logger = console } = {}) {
  let active = false;
  let stopped = false;
  let timer = null;
  async function execute(trigger = 'manual') {
    if (active || stopped) return null;
    active = true;
    try {
      const result = await run();
      logger?.info?.(`Devpost sync (${trigger}): ${result.fetched} fetched, ${result.created} created, ${result.updated} updated, ${result.skipped} skipped, ${result.failed} failed.`);
      return result;
    } catch {
      logger?.warn?.('Devpost sync failed; existing Hackathon data kept.');
      return null;
    } finally { active = false; }
  }
  if (initial) setImmediate(() => { void execute('startup'); });
  timer = setInterval(() => { void execute('interval'); }, intervalMs);
  timer.unref?.();
  return {
    execute,
    stop() { stopped = true; if (timer) clearInterval(timer); timer = null; },
  };
}

module.exports = {
  DEVPOST_API_URL, DEVPOST_MAX_PAGES, DEVPOST_PAGE_SIZE, SYNC_INTERVAL_MS,
  parseSubmissionPeriod, mapDevpostHackathon, fetchDevpostHackathons, syncDevpostHackathons, startDevpostSyncScheduler,
};
