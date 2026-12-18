const { createHash } = require('node:crypto');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const validate = require('../utils/validateAuth');


const message = 'Nếu email đã được đăng ký, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.';
const tokenError = { message: 'Liên kết không hợp lệ, đã hết hạn hoặc đã được sử dụng. Vui lòng yêu cầu liên kết mới.' };
const digest = token => createHash('sha256').update(token).digest('hex');
const versionFilter = version => version === 0 ? { $or: [{ authVersion: 0 }, { authVersion: { $exists: false } }] } : { authVersion: version };
exports.forgot = async (req, res) => {
  const { email } = validate(req.body, ['email']); const config = req.recoveryConfig;
  await require('../services/passwordRecovery').requestRecovery(email, config);
  res.json({ data: { message } });
};
exports.reset = async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !['token', 'password'].includes(key))) return res.status(400).json({ message: 'Dữ liệu không hợp lệ.' });
  const { password } = validate({ password: body.password }, ['password']);
  if (typeof body.token !== 'string' || !/^[a-f0-9]{64}$/.test(body.token)) return res.status(400).json(tokenError);
  const hash = digest(body.token);
  const user = await User.findOne({ passwordResetTokenHash: hash, passwordResetExpiresAt: { $gt: new Date() } });
  if (!user) return res.status(400).json(tokenError);
  const passwordHash = await bcrypt.hash(password, 12);
  const updated = await User.findOneAndUpdate({ _id: user._id, passwordResetTokenHash: hash, passwordResetExpiresAt: { $gt: new Date() }, ...versionFilter(user.authVersion || 0) },
    { $set: { passwordHash, loginFailedAttempts: 0 }, $inc: { authVersion: 1, loginStateVersion: 1 }, $unset: { emailChangePending: '', loginRecoveryAcceptedEventId: '', passwordResetTokenHash: '', passwordResetExpiresAt: '', passwordResetRequestedAt: '', loginLockedUntil: '', loginLockEventId: '' } });
  if (!updated) return res.status(400).json(tokenError);
  res.json({ data: null });
};
