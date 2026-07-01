const express = require('express');
const reportsController = require('../controllers/reports.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const staffOnly = requireRole('ADMINISTRATORS', 'KURSU_VADITAJS');

router.use('/reports', requireAuth, staffOnly);

router.get('/reports/by-course', reportsController.byCourse);
router.get('/reports/by-teacher', reportsController.byTeacher);
router.get('/reports/by-school', reportsController.byInstitution);
router.get('/reports/by-subject', reportsController.bySubject);
router.get('/reports/by-stage', reportsController.byEducationStage);
router.get('/reports/by-month', reportsController.byMonth);
router.get('/reports/by-date', reportsController.byDate);
router.get('/reports/by-instructor', reportsController.byInstructor);
router.get('/reports/conflicts', reportsController.conflicts);
router.get('/reports/workload', reportsController.workload);
router.get('/reports/hour-quota', reportsController.hourQuota);
router.get('/reports/demand', reportsController.demand);
router.get('/reports/providers', reportsController.providers);

module.exports = router;
