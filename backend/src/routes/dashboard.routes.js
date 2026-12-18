const router = require('express').Router();
router.use(require('../middleware/auth').authenticate);
router.use(require('../middleware/onboarding'));
router.get('/', (req, res, next) => Object.keys(req.query).length ? res.status(400).json({ message: 'Query không được hỗ trợ.' }) : next(), require('../controllers/dashboard.controller').get);
module.exports = router;