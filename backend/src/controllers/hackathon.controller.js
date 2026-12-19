const mongoose = require('mongoose');
const Hackathon = require('../models/Hackathon');
const { validateInput, validateDates, parseQuery } = require('../utils/validateHackathon');
function validId(req, res) {
  if (mongoose.isObjectIdOrHexString(req.params.id)) return true;
  res.status(400).json({ message: 'ID không hợp lệ.' }); return false;
}
const missing = res => res.status(404).json({ message: 'Không tìm thấy Hackathon.' });
exports.list = async (req, res) => {
  const { filter, page, limit } = parseQuery(req.query, req.path === '/admin/hackathons');
  const [items, total] = await Promise.all([
    Hackathon.find(filter).sort({ startDate: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Hackathon.countDocuments(filter),
  ]);
  res.json({ data: { items, total, page, limit } });
};
exports.detail = async (req, res) => {
  if (!validId(req, res)) return;
  const record = await Hackathon.findOne({ _id: req.params.id, archived: false });
  if (!record) return missing(res);
  res.json({ data: record });
};
exports.create = async (req, res) => {
  const input = validateInput(req.body); validateDates(input);
  res.status(201).json({ data: await Hackathon.create(input) });
};
exports.update = async (req, res) => {
  if (!validId(req, res)) return;
  const input = validateInput(req.body, true);
  const record = await Hackathon.findById(req.params.id);
  if (!record) return missing(res);
  validateDates({ ...record.toObject(), ...input });
  Object.assign(record, input);
  // Save only edited fields; do not change archive state.
  try { await record.save(); }
  catch (error) { if (error.name === 'DocumentNotFoundError') return missing(res); throw error; }
  res.json({ data: record });
};
exports.archive = async (req, res) => {
  if (!validId(req, res)) return;
  const record = await Hackathon.findByIdAndUpdate(req.params.id, { $set: { archived: true } });
  if (!record) return missing(res);
  res.json({ data: null });
};

exports.restore = async (req, res) => {
  if (!validId(req, res)) return;
  if (req.body !== undefined || Object.keys(req.query).length) return res.status(400).json({ message: 'Request không hợp lệ.' });
  const record = await Hackathon.findByIdAndUpdate(req.params.id, { $set: { archived: false } });
  if (!record) return missing(res);
  res.json({ data: null });
};
