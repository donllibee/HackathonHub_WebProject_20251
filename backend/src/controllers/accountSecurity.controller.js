const bcrypt = require('bcrypt');
const { randomBytes } = require('node:crypto');
const User = require('../models/User');
const validate = require('../utils/validateAuth');
const { body, fail } = require('../utils/teamInput');
const { resetUnset, pendingUnset, lockUnset, digest, tokenValid, securityFilter } = require('../utils/accountSecurity');
const mail = require('../services/email');
const { enforce } = require('../middleware/accountSecurityRate');
const unavailable = 'Thay đổi email chưa khả dụng. Vui lòng thử lại sau.';
const invalidToken = 'Liên kết không hợp lệ, đã hết hạn hoặc đã được sử dụng.';
const fields = '+passwordHash +loginStateVersion +emailChangePending +emailChangeRequestedAt';
async function verifyCurrent(req) {
  validate({ password: req.body.currentPassword }, ['password'], { login: true });
  const user = await User.findById(req.user._id).select(fields);
  if (!user || (user.authVersion || 0) !== (req.user.authVersion || 0)) fail(409, 'Trạng thái tài khoản đã thay đổi. Vui lòng thử lại.');
  if (!await bcrypt.compare(req.body.currentPassword, user.passwordHash)) fail(400, 'Mật khẩu hiện tại không chính xác.');
  return user;
}
exports.changePassword = async (req, res) => {
  body(req.body, ['currentPassword', 'newPassword'], ['currentPassword', 'newPassword']);
  const { password } = validate({ password: req.body.newPassword }, ['password']);
  const user = await verifyCurrent(req);
  if (await bcrypt.compare(password, user.passwordHash)) fail(400, 'Mật khẩu mới phải khác mật khẩu hiện tại.');
  const passwordHash = await bcrypt.hash(password, 12);
  const changed = await User.findOneAndUpdate({ ...securityFilter(user, true), passwordHash: user.passwordHash },
    { $set: { passwordHash, loginFailedAttempts: 0 }, $inc: { authVersion: 1, loginStateVersion: 1 }, $unset: { ...resetUnset, ...pendingUnset, ...lockUnset } });
  if (!changed) return res.status(409).json({ message: 'Trạng thái tài khoản đã thay đổi. Vui lòng thử lại.' });
  res.json({ data: null });
};
exports.requestEmail = async (req, res) => {
  const config = req.app.locals.emailChangeConfig;
  if (!config) return res.status(503).json({ message: unavailable });
  body(req.body, ['newEmail', 'currentPassword'], ['newEmail', 'currentPassword']);
  const { email } = validate({ email: req.body.newEmail }, ['email']);
  const user = await verifyCurrent(req);
  if (email === user.email) fail(400, 'Email mới phải khác email hiện tại.');
  if (await User.exists({ email })) return res.status(409).json({ message: 'Không thể sử dụng địa chỉ email này.' });
  const now = new Date();
  if (user.emailChangeRequestedAt && now - user.emailChangeRequestedAt < 60000) {
    return res.set('Retry-After', String(Math.max(1, Math.ceil((60000 - (now - user.emailChangeRequestedAt)) / 1000)))).status(429).json({ message: 'Vui lòng chờ trước khi gửi lại email xác minh.' });
  }
  if (!await enforce(req, res, [['change-email-user', String(user._id), 3600, 3], ['change-email-target', email, 3600, 3]])) return;
  const token = randomBytes(32).toString('hex');
  const pending = { newEmail: email, originalEmail: user.email, tokenHash: digest(token), authVersionAtRequest: user.authVersion || 0, requestedAt: now, expiresAt: new Date(+now + config.ttl * 60000) };
  const claimed = await User.findOneAndUpdate({ ...securityFilter(user, true), email: user.email, passwordHash: user.passwordHash,
    $or: [{ emailChangeRequestedAt: { $exists: false } }, { emailChangeRequestedAt: { $lte: new Date(now - 60000) } }] },
  { $set: { emailChangePending: pending, emailChangeRequestedAt: now }, $inc: { loginStateVersion: 1 } });
  if (!claimed) return res.status(409).json({ message: 'Trạng thái tài khoản đã thay đổi. Vui lòng thử lại.' });
  try { await mail.sendEmail(config, mail.emailChangeVerification(config, email, token)); }
  catch {
    // Restore a superseded pending link only if this exact claim still owns the state.
    const previous = user.emailChangePending;
    const rollback = previous?.expiresAt > new Date() && previous.authVersionAtRequest === (user.authVersion || 0)
      ? { $set: { emailChangePending: previous } } : { $unset: pendingUnset };
    await User.updateOne({ ...securityFilter(user), email: user.email, 'emailChangePending.tokenHash': pending.tokenHash }, rollback);
    console.warn('Email change verification delivery failed.');
    return res.status(503).json({ message: 'Không thể gửi email xác minh. Vui lòng thử lại sau.' });
  }
  res.json({ data: null });
};
exports.verifyEmail = async (req, res) => {
  const config = req.app.locals.emailChangeConfig;
  if (!config) return res.status(503).json({ message: unavailable });
  body(req.body, ['token'], ['token']);
  if (!tokenValid(req.body.token)) return res.status(400).json({ message: invalidToken });
  const hash = digest(req.body.token);
  const user = await User.findOne({ 'emailChangePending.tokenHash': hash, 'emailChangePending.expiresAt': { $gt: new Date() } }).select('+emailChangePending');
  const pending = user?.emailChangePending;
  if (!pending || !pending.newEmail || pending.originalEmail !== user.email || pending.authVersionAtRequest !== (user.authVersion || 0)) return res.status(400).json({ message: invalidToken });
  let changed;
  try {
    changed = await User.findOneAndUpdate({ ...securityFilter(user), email: pending.originalEmail,
      'emailChangePending.tokenHash': hash, 'emailChangePending.expiresAt': { $gt: new Date() },
      'emailChangePending.newEmail': pending.newEmail, 'emailChangePending.authVersionAtRequest': user.authVersion || 0 },
    { $set: { email: pending.newEmail }, $inc: { authVersion: 1, loginStateVersion: 1 }, $unset: { ...pendingUnset, ...resetUnset } });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return res.status(409).json({ message: 'Không thể sử dụng địa chỉ email này.' });
  }
  if (!changed) return res.status(400).json({ message: invalidToken });
  try { await mail.sendEmail(config, mail.emailChangedNotification(pending.originalEmail)); }
  catch { console.warn('Email change security notification delivery failed.'); }
  // Identifies only the successfully verified owner, allowing safe current-session cleanup.
  res.set('X-Email-Change-User-Id', String(user._id)).json({ data: null });
};
exports.logoutAll = async (req, res) => {
  body(req.body, []);
  const changed = await User.findOneAndUpdate(securityFilter(req.user), { $inc: { authVersion: 1, loginStateVersion: 1 }, $unset: pendingUnset });
  if (!changed) return res.status(409).json({ message: 'Trạng thái tài khoản đã thay đổi. Vui lòng thử lại.' });
  res.json({ data: null });
};
