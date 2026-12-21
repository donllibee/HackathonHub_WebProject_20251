const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { secret } = require('../utils/auth');
async function authenticate(req, res, next) {
  const match = /^Bearer (\S+)$/.exec(req.get('Authorization') || '');
  if (!match) return res.status(401).json({ message: 'Vui lòng đăng nhập.' });
  let payload;
  try { payload = jwt.verify(match[1], secret(), { algorithms: ['HS256'] }); }
  catch { return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' }); }
  if (!payload || !mongoose.isObjectIdOrHexString(payload.userId)) return res.status(401).json({ message: 'Token không hợp lệ.' });
  try {
    const user = await User.findById(payload.userId);
    if (!user) return res.status(401).json({ message: 'Vui lòng đăng nhập lại.' });
    const version = payload.authVersion === undefined ? 0 : payload.authVersion;
    if (!Number.isInteger(version) || version < 0 || version !== (user.authVersion || 0)) return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' });
    req.user = user;
    next();
  } catch (error) { next(error); }
}
async function optionalAuthenticate(req, res, next) {
  const match = /^Bearer (\S+)$/.exec(req.get('Authorization') || '');
  if (!match) return next();
  try {
    const payload = jwt.verify(match[1], secret(), { algorithms: ['HS256'] });
    if (!payload || !mongoose.isObjectIdOrHexString(payload.userId)) return next();
    const user = await User.findById(payload.userId);
    if (!user) return next();
    const version = payload.authVersion === undefined ? 0 : payload.authVersion;
    if (!Number.isInteger(version) || version < 0 || version !== (user.authVersion || 0)) return next();
    req.user = user;
  } catch {
    // Public endpoints fall back to guest view on invalid/expired token.
  }
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Vui lòng đăng nhập.' });
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' });
  next();
}
module.exports = { authenticate, optionalAuthenticate, requireAdmin };
