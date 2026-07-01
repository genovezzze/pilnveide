const express = require('express');
const registrationController = require('../controllers/registration.controller');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/registrations', requireAuth, registrationController.create);
router.post('/registrations/:id/cancel', requireAuth, registrationController.cancel);
router.get('/my/registrations', requireAuth, registrationController.myRegistrations);

module.exports = router;
