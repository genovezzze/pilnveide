const express = require('express');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  res.redirect('/courses');
});

router.use(require('./auth.routes'));
router.use(require('./catalog.routes'));
router.use(require('./registration.routes'));
router.use(require('./admin.routes'));
router.use(require('./reports.routes'));
router.use(require('./dashboard.routes'));
router.use(require('./api.routes'));

module.exports = router;
