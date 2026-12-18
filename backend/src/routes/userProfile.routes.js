const router = require('express').Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(require('../middleware/auth').authenticate);
router.use(require('../middleware/onboarding'));
router.get('/:userId/profile', (req, res, next) => {
  if (Object.keys(req.query).length || req.body !== undefined) return res.status(400).json({ message: 'Request không hợp lệ.' });
  next();
}, require('../controllers/publicProfile.controller').get);
module.exports = router;
