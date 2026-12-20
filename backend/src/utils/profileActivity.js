const normalizeRegistrationStatus = require('./registrationStatus');
const { Types } = require('mongoose');
function invalid() { const error = new Error('Tham số hoạt động không hợp lệ.'); error.status = 400; throw error; }
function parseActivityQuery(query) {
  if (Object.keys(query).some(key => !['kind', 'limit', 'cursor'].includes(key)) || !['registrations', 'teams', 'tasks'].includes(query.kind)) invalid();
  const { kind } = query;
  if (query.limit !== undefined && (typeof query.limit !== 'string' || !/^(?:[1-9]|1[0-9]|20)$/.test(query.limit))) invalid();
  const limit = query.limit === undefined ? 10 : Number(query.limit);
  let after = {};
  if (query.cursor !== undefined) {
    const token = query.cursor;
    if (typeof token !== 'string' || token.length > 512 || !/^[A-Za-z0-9_-]+$/.test(token)) invalid();
    let cursor;
    try {
      const bytes = Buffer.from(token, 'base64url');
      if (bytes.toString('base64url') !== token) invalid();
      cursor = JSON.parse(bytes.toString('utf8'));
    } catch { invalid(); }
    if (!cursor || typeof cursor !== 'object' || Array.isArray(cursor) || Object.keys(cursor).sort().join(',') !== '_id,kind,updatedAt'
      || cursor.kind !== kind || typeof cursor._id !== 'string' || !/^[a-f0-9]{24}$/.test(cursor._id)
      || typeof cursor.updatedAt !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(cursor.updatedAt)) invalid();
    const date = new Date(cursor.updatedAt);
    if (!Number.isFinite(+date) || date.toISOString() !== cursor.updatedAt) invalid();
    after = { $or: [{ updatedAt: { $lt: date } }, { updatedAt: date, _id: { $lt: new Types.ObjectId(cursor._id) } }] };
  }
  return { kind, limit, after };
}
function pageResult(records, kind, limit, map) {
  const page = records.slice(0, limit);
  const last = page.at(-1);
  return { items: page.map(map), nextCursor: records.length > limit && last ? Buffer.from(JSON.stringify({ kind, updatedAt: new Date(last.updatedAt).toISOString(), _id: String(last._id) })).toString('base64url') : null };
}
const hackathonDto = value => value ? { _id: String(value._id), title: value.title, archived: value.archived } : null;
function activityDto(record, kind, owner, teamMap = new Map()) {
  const common = { _id: String(record._id), updatedAt: record.updatedAt };
  if (kind === 'tasks') {
    const team = teamMap.get(String(record.teamId));
    return { ...common, title: record.title, status: record.status, team: team ? { _id: String(team._id), name: team.name } : null };
  }
  if (kind === 'registrations') return { ...common, status: normalizeRegistrationStatus(record.status), createdAt: record.createdAt, hackathon: hackathonDto(record.hackathonId) };
  return { ...common, name: record.name, relationship: String(record.leaderId) === String(owner) ? 'leader' : 'member', createdAt: record.createdAt, hackathon: hackathonDto(record.hackathonId) };
}
module.exports = { parseActivityQuery, pageResult, activityDto };
