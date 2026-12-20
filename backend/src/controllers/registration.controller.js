const normalizeRegistrationStatus = require('../utils/registrationStatus');
const Registration = require('../models/Registration');
const Hackathon = require('../models/Hackathon');
const { body, id, fail } = require('../utils/teamInput');
async function record(item) {
  return { ...item.toJSON(), status: normalizeRegistrationStatus(item.status), hackathon: await Hackathon.findById(item.hackathonId).select('_id title archived registrationDeadline startDate registrationUrl').lean() };
}
exports.list = async (req, res) => res.json({ data: await Promise.all((await Registration.find({ userId: req.user._id }).sort({ createdAt: -1, _id: -1 })).map(record)) });
exports.create = async (req, res) => {
  body(req.body, ['hackathonId'], ['hackathonId']); id(req.body.hackathonId);
  if (!await Hackathon.exists({ _id: req.body.hackathonId, archived: false })) fail(404, 'Không tìm thấy Hackathon.');
  const item = await Registration.create({ userId: req.user._id, hackathonId: req.body.hackathonId });
  res.status(201).json({ data: await record(item) });
};
exports.update = async (req, res) => {
  id(req.params.id); body(req.body, ['status'], ['status']);
  if (!['saved', 'registered'].includes(req.body.status)) fail(400, 'Trạng thái không hợp lệ.');
  const item = await Registration.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { status: req.body.status }, { returnDocument: 'after', runValidators: true });
  if (!item) fail(404, 'Không tìm thấy lượt lưu.');
  res.json({ data: await record(item) });
};
exports.remove = async (req, res) => {
  id(req.params.id);
  if (!await Registration.findOneAndDelete({ _id: req.params.id, userId: req.user._id })) fail(404, 'Không tìm thấy lượt lưu.');
  res.json({ data: null });
};
