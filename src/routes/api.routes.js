const express = require('express');
const apiController = require('../controllers/api.controller');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/api/sessions/:id/capacity', requireAuth, apiController.sessionCapacity);
router.get('/api/sessions/conflicts', requireAuth, apiController.sessionConflicts);

module.exports = router;
