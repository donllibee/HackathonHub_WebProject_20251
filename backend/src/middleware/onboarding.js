module.exports = function requireOnboarding(req, res, next) {
  if (!require('../utils/onboarding').completed(req.user)) return res.status(403).json({ code: 'ONBOARDING_REQUIRED', message: 'Vui lòng hoàn thiện hồ sơ trước khi tiếp tục.' });
  next();
};
