const bcrypt = require('bcrypt');
const User = require('../models/User');
const validate = require('../utils/validateAuth');
const { publicUser, tokenFor } = require('../utils/auth');
exports.register = async (req, res) => {
  const input = validate(req.body, ['name', 'email', 'password']);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ name: input.name, email: input.email, passwordHash, role: 'user' });
  res.status(201).json({ data: { user: publicUser(user), token: tokenFor(user) } });
};
exports.login = async (req, res) => {
  const input = validate(req.body, ['email', 'password']);
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  // Compare even for unknown email to reduce timing differences.
  const hash = user?.passwordHash || await bcrypt.hash('not-a-user-password', 12);
  const matches = await bcrypt.compare(input.password, hash);
  if (!user || !matches) return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
  res.json({ data: { user: publicUser(user), token: tokenFor(user) } });
};
exports.me = (req, res) => res.json({ data: publicUser(req.user) });
exports.update = async (req, res) => {
  const input = validate(req.body, ['name']);
  req.user.name = input.name;
  await req.user.save();
  res.json({ data: publicUser(req.user) });
};
