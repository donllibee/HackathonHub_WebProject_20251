const bcrypt = require('bcrypt');
const User = require('../models/User');
const validate = require('../utils/validateAuth');
const { publicUser, tokenFor } = require('../utils/auth');
exports.register = async (req, res) => {
  const input = validate(req.body, ['name', 'email', 'password']);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ name: input.name, email: input.email, passwordHash, role: 'user', onboardingCompleted: false });
  res.status(201).json({ data: { user: publicUser(user), token: tokenFor(user) } });
};
exports.login = async (req, res) => {
  const input = validate(req.body, ['email', 'password'], { login: true });
  const user = await require('../services/loginSecurity').passwordLogin(input, req.app.locals.authSecurityConfig, req.app.locals.recoveryConfig);
  if (!user) return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Email hoặc mật khẩu không chính xác.' });
  if (user.locked) return res.status(401).json({ code: user.recoveryAccepted ? 'ACCOUNT_LOCKED_RECOVERY_ACCEPTED' : 'ACCOUNT_LOCKED', message: user.recoveryAccepted ? 'Tài khoản đã bị khóa tạm thời. Vui lòng kiểm tra email để đặt lại mật khẩu.' : 'Tài khoản đã bị khóa tạm thời. Vui lòng thử lại sau hoặc sử dụng chức năng Quên mật khẩu.' });
  res.json({ data: { user: publicUser(user), token: tokenFor(user) } });
};
exports.me = (req, res) => res.json({ data: publicUser(req.user) });
exports.update = async (req, res) => {
  const input = validate(req.body, ['name']);
  const user = await User.findOneAndUpdate({ _id: req.user._id }, { $set: { name: input.name }, $inc: { profileRevision: 1 } }, { returnDocument: 'after', runValidators: true });
  if (!user) return res.status(401).json({ message: 'Vui lòng đăng nhập lại.' });
  res.json({ data: publicUser(user) });
};
