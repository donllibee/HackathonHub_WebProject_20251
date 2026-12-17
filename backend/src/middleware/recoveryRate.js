const { createHmac } = require('node:crypto');
const Bucket = require('../models/AuthRateLimit');
async function consume(config, scope, identity, seconds, limit) {
  const now = Date.now(); const window = Math.floor(now / (seconds * 1000));
  const _id = createHmac('sha256', config.keySecret).update(JSON.stringify([scope, identity, window])).digest('hex');
  const expiresAt = new Date((window + 1) * seconds * 1000);
  let bucket;
  try { bucket = await Bucket.findOneAndUpdate({ _id }, { $inc: { count: 1 }, $setOnInsert: { expiresAt } }, { upsert: true, returnDocument: 'after' }); }
  catch (error) {
    if (error.code !== 11000) throw error;
    bucket = await Bucket.findOneAndUpdate({ _id }, { $inc: { count: 1 } }, { returnDocument: 'after' });
  }
  return { allowed: Boolean(bucket && bucket.count <= limit), retryAfter: Math.max(1, Math.ceil((expiresAt - now) / 1000)) };
}
async function recoveryGuard(req, res, next) {
  res.set('Cache-Control', 'no-store');
  let config;
  try { config = req.app.locals.recoveryConfig; } catch { /* response must not expose configuration */ }
  if (!config) return res.status(503).json({ message: 'Khôi phục mật khẩu chưa khả dụng. Vui lòng thử lại sau.' });
  try {
    // Trust only the socket peer until the deployment proxy topology is verified.
    const result = await consume(config, req.path, req.socket.remoteAddress || 'unknown', config.window * 60, req.path === '/forgot-password' ? config.forgotMax : config.resetMax);
    if (!result.allowed) return res.set('Retry-After', String(result.retryAfter)).status(429).json({ message: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.' });
    req.recoveryConfig = config;
    next();
  } catch { res.status(503).json({ message: 'Khôi phục mật khẩu tạm thời không khả dụng.' }); }
}
module.exports = { consume, recoveryGuard };

async function loginGuard(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const config = req.app.locals.authSecurityConfig;
  try {
    const result = await consume(config, '/login', req.socket.remoteAddress || 'unknown', config.window * 60, config.loginMax);
    if (!result.allowed) return res.set('Retry-After', String(result.retryAfter)).status(429).json({ message: 'Bạn đã thực hiện quá nhiều yêu cầu. Vui lòng thử lại sau.' });
    next();
  } catch { res.status(503).json({ message: 'Đăng nhập tạm thời không khả dụng. Vui lòng thử lại sau.' }); }
}
module.exports.loginGuard = loginGuard;
