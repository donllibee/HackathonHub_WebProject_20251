const Hackathon = require('../models/Hackathon');
const { validateInput, validateDates } = require('../utils/validateHackathon');
const { normalizeTitle } = require('./sources/common');

const SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;
const DEDUPE_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

function timeValue(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date.getTime() : null;
}

function isSimilarRecord(input, row) {
  const title = normalizeTitle(input.title);
  if (!title || normalizeTitle(row.title) !== title) return false;
  const candidateStart = input.startDate.getTime();
  const candidateEnd = (input.endDate || input.startDate).getTime();
  const rowStart = timeValue(row.startDate);
  const rowEnd = timeValue(row.endDate || row.startDate);
  const startClose = rowStart !== null && Math.abs(rowStart - candidateStart) <= DEDUPE_WINDOW_MS;
  const endClose = rowEnd !== null && Math.abs(rowEnd - candidateEnd) <= DEDUPE_WINDOW_MS;
  return startClose || endClose;
}

async function loadExistingRows(HackathonModel) {
  if (typeof HackathonModel.find !== 'function') return [];
  try {
    const rows = await HackathonModel.find({ archived: { $ne: true } })
      .select('_id source sourceId title sourceUrl startDate endDate')
      .lean();
    return Array.isArray(rows) ? rows : [];
  } catch { return []; }
}

async function syncSource(adapter, { HackathonModel = Hackathon, fetchImpl = fetch, timeoutMs = 15000, now = new Date(), dedupeCrossSource = true } = {}) {
  const result = await adapter.fetchCandidates({ fetchImpl, timeoutMs, now });
  const normalized = Array.isArray(result)
    ? { fetched: result.length, items: result, skipped: 0 }
    : { fetched: result?.fetched ?? result?.items?.length ?? 0, items: result?.items || [], skipped: result?.skipped || 0 };
  const summary = {
    source: adapter.name,
    fetched: normalized.fetched,
    created: 0,
    updated: 0,
    skipped: normalized.skipped,
    failed: 0,
  };
  const existingRows = dedupeCrossSource ? await loadExistingRows(HackathonModel) : [];
  const seen = new Set();

  for (const mapped of normalized.items) {
    if (!mapped || typeof mapped.sourceId !== 'string' || !mapped.sourceId.trim() || mapped.sourceId.length > 100 || !mapped.fields) {
      summary.skipped++;
      continue;
    }
    const sourceId = mapped.sourceId.trim();
    if (seen.has(sourceId)) { summary.skipped++; continue; }
    seen.add(sourceId);

    let input;
    try { input = validateInput(mapped.fields); validateDates(input); }
    catch { summary.failed++; continue; }

    const source = adapter.name;
    const doc = { ...input, source, sourceId };
    const cacheRow = {
      _id: null, source, sourceId, title: input.title, sourceUrl: input.sourceUrl || null,
      startDate: input.startDate, endDate: input.endDate || input.startDate,
    };
    try {
      const existing = await HackathonModel.findOne({
        $or: [
          { source, sourceId },
          { source, sourceUrl: input.sourceUrl },
        ],
      }).select('_id').lean();
      if (existing) {
        await HackathonModel.updateOne({ _id: existing._id }, { $set: doc }, { runValidators: true });
        summary.updated++;
        const cached = existingRows.find(row => String(row._id) === String(existing._id));
        if (cached) Object.assign(cached, cacheRow, { _id: existing._id });
        else existingRows.push({ ...cacheRow, _id: existing._id });
        continue;
      }
      if (dedupeCrossSource && existingRows.some(row => isSimilarRecord(input, row))) {
        summary.skipped++;
        continue;
      }
      try {
        const created = await HackathonModel.create(doc);
        summary.created++;
        existingRows.push({ ...cacheRow, _id: created?._id ?? null });
      } catch (error) {
        if (error?.code !== 11000) { summary.failed++; continue; }
        const update = await HackathonModel.updateOne(
          { source, sourceId },
          { $set: doc },
          { runValidators: true },
        );
        if (update?.matchedCount || update?.modifiedCount || update?.acknowledged) summary.updated++;
        else summary.failed++;
      }
    } catch { summary.failed++; }
  }
  return summary;
}

async function syncAllSources({ sources, HackathonModel = Hackathon, fetchImpl = fetch, timeoutMs = 15000, now = new Date(), logger = null, dedupeCrossSource = true } = {}) {
  const list = sources || require('./sources').SOURCES;
  const results = [];
  for (const adapter of list) {
    try {
      const summary = await syncSource(adapter, { HackathonModel, fetchImpl, timeoutMs, now, dedupeCrossSource });
      results.push(summary);
    } catch {
      results.push({ source: adapter.name, fetched: 0, created: 0, updated: 0, skipped: 0, failed: 0, error: true });
      logger?.warn?.(`${adapter.name} sync failed; existing Hackathon data kept.`);
    }
  }
  const totals = results.reduce((acc, item) => {
    acc.fetched += item.fetched; acc.created += item.created; acc.updated += item.updated;
    acc.skipped += item.skipped; acc.failed += item.failed;
    if (item.error) acc.sourcesFailed += 1;
    return acc;
  }, { fetched: 0, created: 0, updated: 0, skipped: 0, failed: 0, sourcesFailed: 0 });
  return { sources: results, totals };
}

function startHackathonSyncScheduler({ run = syncAllSources, intervalMs = SYNC_INTERVAL_MS, initial = true, logger = console } = {}) {
  let active = false;
  let stopped = false;
  let timer = null;
  async function execute(trigger = 'manual') {
    if (active || stopped) return null;
    active = true;
    try {
      const result = await run();
      const totals = result?.totals || { fetched: 0, created: 0, updated: 0, skipped: 0, failed: 0, sourcesFailed: 0 };
      logger?.info?.(`Hackathon sync (${trigger}): ${totals.fetched} fetched, ${totals.created} created, ${totals.updated} updated, ${totals.skipped} skipped, ${totals.failed} failed${totals.sourcesFailed ? `, ${totals.sourcesFailed} source(s) unavailable` : ''}.`);
      return result;
    } catch {
      logger?.warn?.('Hackathon sync failed; existing Hackathon data kept.');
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

module.exports = { SYNC_INTERVAL_MS, DEDUPE_WINDOW_MS, isSimilarRecord, syncSource, syncAllSources, startHackathonSyncScheduler };
