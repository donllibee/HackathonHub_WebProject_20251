const User = require('../models/User');

function invalid() {
  const error = new Error('Request không hợp lệ.');
  error.status = 400;
  throw error;
}

exports.list = async (req, res) => {
  const query = req.query;
  if (req.body !== undefined || Object.keys(query).some(key => !['q', 'role', 'page', 'limit'].includes(key)) || Object.values(query).some(value => typeof value !== 'string')) invalid();
  function number(key, fallback, maximum) {
    if (query[key] === undefined) return fallback;
    if (!/^[1-9]\d*$/.test(query[key])) invalid();
    const value = Number(query[key]);
    if (!Number.isSafeInteger(value) || value > maximum) invalid();
    return value;
  }
  const page = number('page', 1, Number.MAX_SAFE_INTEGER);
  const limit = number('limit', 12, 50);
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) invalid();
  const filter = {};
  if (query.role !== undefined) {
    if (!['admin', 'user'].includes(query.role)) invalid();
    filter.role = query.role;
  }
  if (query.q !== undefined) {
    if (query.q.length > 100) invalid();
    const escaped = query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (query.q.trim()) filter.$or = [{ name: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }];
  }
  const [records, total] = await Promise.all([
    User.find(filter).select('_id name email role createdAt').sort({ createdAt: -1, _id: -1 }).skip(offset).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const items = records.map(user => ({ _id: user._id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt }));
  res.json({ data: { items, total, page, limit } });
};
