const router = require('express').Router();
const { authenticate } = require('../middleware/auth');

router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(authenticate, require('../middleware/onboarding'));
router.get('/', (req, res, next) => {
  if (Object.keys(req.query).length || req.body !== undefined) return res.status(400).json({ message: 'Request không hợp lệ.' });
  next();
}, require('../controllers/schedule.controller').get);

module.exports = router;
