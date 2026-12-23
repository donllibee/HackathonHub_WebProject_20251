const router = require('express').Router();
const { authenticate, optionalAuthenticate, requireAdmin } = require('../middleware/auth');
const controller = require('../controllers/hackathon.controller');
const teamController = require('../controllers/team.controller');
router.get('/hackathons', controller.list);
router.get('/hackathons/:id/public-teams', optionalAuthenticate, async (req, res, next) => {
  try { await teamController.listPublicByHackathon(req, res); }
  catch (error) {
    if (error.status === 404) return res.status(404).json({ message: 'Không tìm thấy Hackathon.' });
    next(error);
  }
});
router.get('/hackathons/:id', controller.detail);
router.get('/admin/hackathons', authenticate, require('../middleware/onboarding'), requireAdmin, controller.list);
router.post('/hackathons', authenticate, require('../middleware/onboarding'), requireAdmin, controller.create);
router.patch('/hackathons/:id', authenticate, require('../middleware/onboarding'), requireAdmin, controller.update);
router.delete('/hackathons/:id', authenticate, require('../middleware/onboarding'), requireAdmin, controller.archive);
router.post('/hackathons/:id/restore', authenticate, require('../middleware/onboarding'), requireAdmin, controller.restore);
module.exports = router;
