const express = require('express');
const catalogController = require('../controllers/catalog.controller');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/courses', requireAuth, catalogController.listCourses);
router.get('/courses/:id', requireAuth, catalogController.showCourse);

module.exports = router;
