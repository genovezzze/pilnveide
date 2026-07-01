const express = require('express');
const adminController = require('../controllers/admin.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const manage = requireRole('ADMINISTRATORS', 'KURSU_VADITAJS');

router.use(requireAuth);

router.get('/admin/courses', manage, adminController.listCourses);
router.get('/admin/courses/new', manage, adminController.newCourseForm);
router.post('/admin/courses', manage, adminController.createCourse);
router.get('/admin/courses/:id/edit', manage, adminController.editCourseForm);
router.post('/admin/courses/:id', manage, adminController.updateCourse);
router.post('/admin/courses/:id/publish', manage, adminController.publishCourse);
router.post('/admin/courses/:id/close', manage, adminController.closeCourse);

router.get('/admin/modules', manage, adminController.listModules);
router.get('/admin/modules/new', manage, adminController.newModuleForm);
router.post('/admin/modules', manage, adminController.createModule);
router.get('/admin/modules/:id/edit', manage, adminController.editModuleForm);
router.post('/admin/modules/:id', manage, adminController.updateModule);

router.get('/admin/sessions', manage, adminController.listSessions);
router.get('/admin/sessions/new', manage, adminController.newSessionForm);
router.post('/admin/sessions', manage, adminController.createSession);
router.get('/admin/sessions/:id', manage, adminController.showSession);
router.get('/admin/sessions/:id/edit', manage, adminController.editSessionForm);
router.post('/admin/sessions/:id', manage, adminController.updateSession);
router.post('/admin/sessions/:id/cancel', manage, adminController.cancelSession);
router.post('/admin/sessions/:id/registrations/:registrationId/attendance', manage, adminController.setAttendance);

router.get('/admin/approvals', manage, adminController.approvalQueue);
router.post('/admin/approvals/:registrationId/approve', manage, adminController.approve);
router.post('/admin/approvals/:registrationId/reject', manage, adminController.reject);

module.exports = router;
