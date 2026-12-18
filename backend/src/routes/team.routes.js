const router = require('express').Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
const { authenticate } = require('../middleware/auth');
const access = require('../middleware/teamAccess');
const c = require('../controllers/team.controller');
router.use(authenticate);
router.use(require('../middleware/onboarding'));
router.use((req, res, next) => Object.keys(req.query).length ? res.status(400).json({ message: 'Query không được hỗ trợ.' }) : next());
router.route('/').get(c.list).post(c.create);
router.get('/:id', access, c.detail);
router.post('/:id/members', access, c.add);
router.delete('/:id/members/:userId', access, c.remove);
router.use('/:id/tasks', access, require('./task.routes'));
router.use((error, req, res, next) => {
  if (error.code === 11000) return res.status(409).json({ message: 'Một người chỉ được thuộc một đội trong cuộc thi.' });
  if ([400, 403, 404, 409].includes(error.status)) return res.status(error.status).json({ message: error.message });
  next(error);
});
module.exports = router;
