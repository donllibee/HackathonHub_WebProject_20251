const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/accountSecurityRate');
const controller = require('../controllers/accountSecurity.controller');
router.use(['/change-password', '/change-email', '/verify-email-change', '/logout-all'], (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (Object.keys(req.query).length) return res.status(400).json({ message: 'Request không hợp lệ.' });
  next();
});
router.post('/change-password', authenticate, guard('password'), controller.changePassword);
router.post('/change-email', authenticate, guard('email'), controller.requestEmail);
router.post('/verify-email-change', guard('verify'), controller.verifyEmail);
router.post('/logout-all', authenticate, guard('logout'), controller.logoutAll);
router.use((error, req, res, next) => {
  if (error.status === 409) return res.status(409).json({ message: 'Trạng thái tài khoản đã thay đổi. Vui lòng thử lại.' });
  if (error.status === 400 && ['Mật khẩu hiện tại không chính xác.', 'Mật khẩu mới phải khác mật khẩu hiện tại.', 'Email mới phải khác email hiện tại.'].includes(error.message)) return res.status(400).json({ message: error.message });
  next(error);
});
module.exports = router;
