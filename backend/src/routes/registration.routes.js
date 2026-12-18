const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const c = require('../controllers/registration.controller');
router.use(authenticate);
router.use(require('../middleware/onboarding'));
router.use((req, res, next) => Object.keys(req.query).length ? res.status(400).json({ message: 'Query không được hỗ trợ.' }) : next());
router.route('/').get(c.list).post(c.create);
router.route('/:id').patch(c.update).delete(c.remove);
router.use((error, req, res, next) => {
  if (error.code === 11000) return res.status(409).json({ message: 'Bạn đã lưu Hackathon này.' });
  if ([400, 404].includes(error.status)) return res.status(error.status).json({ message: error.message });
  next(error);
});
module.exports = router;