const router = require('express').Router();
const { authenticate, requireAdmin } = require('../middleware/auth');
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(authenticate, require('../middleware/onboarding'), requireAdmin);
router.get('/', require('../controllers/adminUsers.controller').list);
module.exports = router;
