const User = require('../models/User');
const { projection, ownerDto, revisionFilter } = require('../utils/profile');
const { body } = require('../utils/teamInput');
const { completed, validateRequired } = require('../utils/onboarding');
exports.complete = async (req, res) => {
  body(req.body, ['revision'], ['revision']);
  if (!Number.isSafeInteger(req.body.revision) || req.body.revision < 0) return res.status(400).json({ message: 'Revision không hợp lệ.' });
  const user = await User.findById(req.user._id).select(projection).lean();
  if (!user) return res.status(401).json({ message: 'Vui lòng đăng nhập lại.' });
  if (completed(user)) return res.json({ data: ownerDto(user) });
  if ((user.profileRevision || 0) !== req.body.revision) return res.status(409).json({ message: 'Hồ sơ đã thay đổi. Vui lòng tải lại trước khi tiếp tục.' });
  validateRequired(user);
  const changed = await User.findOneAndUpdate({ _id: req.user._id, onboardingCompleted: false, ...revisionFilter(req.body.revision) },
    { $set: { onboardingCompleted: true }, $inc: { profileRevision: 1 } }, { returnDocument: 'after', runValidators: true }).select(projection).lean();
  if (changed) return res.json({ data: ownerDto(changed) });
  const latest = await User.findById(req.user._id).select(projection).lean();
  if (latest && completed(latest)) return res.json({ data: ownerDto(latest) });
  res.status(409).json({ message: 'Hồ sơ đã thay đổi. Vui lòng tải lại trước khi tiếp tục.' });
};
