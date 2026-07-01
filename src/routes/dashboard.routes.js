const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/my/dashboard', requireAuth, dashboardController.myDashboard);
router.get('/reports/schools/:institutionId', requireAuth, dashboardController.schoolOverview);

module.exports = router;
