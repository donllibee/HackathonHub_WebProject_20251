const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(authenticate, require('../middleware/onboarding'));
router.get('/', require('../controllers/personalTasks.controller').list);
router.use((error, req, res, next) => {
  if (error.status === 400) return res.status(400).json({ message: error.message });
  next(error);
});
module.exports = router;
