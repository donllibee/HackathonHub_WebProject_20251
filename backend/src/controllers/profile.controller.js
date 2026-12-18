const User = require('../models/User');
const { validatePatch, revisionFilter, projection, ownerDto } = require('../utils/profile');
exports.get = async (req, res) => {
  const user = await User.findById(req.user._id).select(projection).lean();
  if (!user) return res.status(401).json({ message: 'Vui lòng đăng nhập lại.' });
  res.json({ data: ownerDto(user) });
};
async function update(req, res, validate) {
  if (Object.keys(req.query).length) return res.status(400).json({ message: 'Query không hợp lệ.' });
  const { revision, set } = validate(req.body);
  const user = await User.findOneAndUpdate({ _id: req.user._id, ...revisionFilter(revision) },
    { $set: set, $inc: { profileRevision: 1 } }, { returnDocument: 'after', runValidators: true }).select(projection).lean();
  if (!user) return res.status(409).json({ message: 'Hồ sơ đã được cập nhật ở nơi khác. Hãy tải lại trước khi lưu.' });
  res.json({ data: ownerDto(user) });
};

exports.update = (req, res) => update(req, res, validatePatch);
exports.updatePrivacy = (req, res) => update(req, res, require('../utils/profilePrivacy').validatePrivacy);
