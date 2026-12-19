const limits = { title: 200, organizer: 200, topic: 100, location: 200, description: 10000, registrationUrl: 2048, sourceUrl: 2048 };
const fields = [...Object.keys(limits), 'format', 'registrationDeadline', 'startDate', 'endDate'];
function invalid() { const error = new Error('Invalid Hackathon input'); error.status = 400; throw error; }
function validateInput(body, partial = false) {
  if (!body || Array.isArray(body) || typeof body !== 'object' || !Object.keys(body).length || Object.keys(body).some(key => !fields.includes(key))) invalid();
  const input = {};
  for (const field of fields) {
    const value = body[field];
    const optional = ['sourceUrl', 'endDate'].includes(field);
    if (value === undefined) { if (!partial && !optional) invalid(); continue; }
    if (optional && value === null) { input[field] = null; continue; }
    if (typeof value !== 'string' || !value.trim()) invalid();
    input[field] = value.trim();
    if (limits[field] && input[field].length > limits[field]) invalid();
    if (field === 'format' && !['online', 'offline', 'hybrid'].includes(value)) invalid();
    if (field.endsWith('Url')) {
      let url; try { url = new URL(input[field]); } catch { invalid(); }
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) invalid();
    }
    if (['registrationDeadline', 'startDate', 'endDate'].includes(field)) {
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) invalid();
      const calendar = value.slice(0, 10);
      if (new Date(calendar).toISOString().slice(0, 10) !== calendar) invalid();
      input[field] = new Date(value);
    }
  }
  return input;
}
function validateDates(record) {
  if (record.registrationDeadline > record.startDate || (record.endDate && record.endDate < record.startDate)) invalid();
}
function parseQuery(query, includeArchived = false, now = new Date()) {
  const allowed = ['q', 'topic', 'format', 'openOnly', 'page', 'limit', ...(includeArchived ? ['archived'] : [])];
  if (Object.keys(query).some(key => !allowed.includes(key)) || Object.values(query).some(value => typeof value !== 'string')) invalid();
  const number = (key, fallback, maximum) => {
    if (query[key] === undefined) return fallback;
    if (!/^[1-9]\d*$/.test(query[key])) invalid();
    const value = Number(query[key]);
    if (!Number.isSafeInteger(value) || value > maximum) invalid();
    return value;
  };
  const page = number('page', 1, Number.MAX_SAFE_INTEGER);
  const limit = number('limit', 12, 50);
  if (!Number.isSafeInteger((page - 1) * limit)) invalid();
  const filter = includeArchived ? {} : { archived: false };
  if (query.archived !== undefined) {
    if (!['true', 'false'].includes(query.archived)) invalid();
    filter.archived = query.archived === 'true';
  }
  for (const field of ['q', 'topic']) {
    if (query[field] !== undefined && query[field].length > (field === 'q' ? 200 : 100)) invalid();
  }
  if (query.q?.trim()) filter.title = { $regex: query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (query.topic?.trim()) filter.topic = { $regex: query.topic.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (query.format !== undefined) {
    if (!['online', 'offline', 'hybrid'].includes(query.format)) invalid();
    filter.format = query.format;
  }
  if (query.openOnly !== undefined && !['true', 'false'].includes(query.openOnly)) invalid();
  if (query.openOnly === 'true') filter.registrationDeadline = { $gte: now };
  return { filter, page, limit };
}
module.exports = { limits, fields, validateInput, validateDates, parseQuery };
