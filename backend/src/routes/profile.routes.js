const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/profile.controller');
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(authenticate);
router.use((req, res, next) => {
  if (req.method === 'GET' && req.body !== undefined) return res.status(400).json({ message: 'Request không hợp lệ.' });
  if (req.path !== '/me/activity' && Object.keys(req.query).length) return res.status(400).json({ message: 'Query không hợp lệ.' });
  next();
});
router.get('/me', controller.get);
router.patch('/me', controller.update);
router.patch('/me/privacy', controller.updatePrivacy);
router.post('/me/complete-onboarding', require('../controllers/onboarding.controller').complete);
router.get('/me/preview', require('../middleware/onboarding'), require('../controllers/publicProfile.controller').preview);
router.get('/me/activity', require('../middleware/onboarding'), require('../controllers/profileActivity.controller').get);
module.exports = router;
