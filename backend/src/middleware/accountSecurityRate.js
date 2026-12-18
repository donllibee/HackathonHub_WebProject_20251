const rate = require('./recoveryRate');
async function enforce(req, res, limits) {
  const config = req.app.locals.authSecurityConfig;
  try {
    for (const [scope, identity, seconds, limit] of limits) {
      const result = await rate.consume(config, scope, identity, seconds, limit);
      if (!result.allowed) {
        res.set('Retry-After', String(result.retryAfter)).status(429).json({ message: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.' }); return false;
      }
    }
    return true;
  } catch { res.status(503).json({ message: 'Chức năng bảo mật tạm thời không khả dụng.' }); return false; }
}
function guard(operation) {
  return async (req, res, next) => {
    const source = req.socket.remoteAddress || 'unknown'; const user = String(req.user?._id);
    const limits = {
      password: [['change-password-user', user, 900, 5], ['change-password-source', source, 900, 10]],
      email: [['change-email-source', source, 900, 5]],
      verify: [['verify-email-source', source, 900, 10]],
      logout: [['logout-all-user', user, 900, 10]],
    }[operation];
    if (await enforce(req, res, limits)) next();
  };
}
module.exports = { guard, enforce };
