const router = require('express').Router({ mergeParams: true });
const c = require('../controllers/task.controller');
router.route('/').get(c.list).post(c.create);
router.patch('/:taskId/status', c.update(true));
router.post('/:taskId/review', c.review);
router.post('/:taskId/reopen', c.reopen);
router.route('/:taskId').patch(c.update(false)).delete(c.remove);
module.exports = router;
