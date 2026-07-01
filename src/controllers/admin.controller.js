const adminService = require('../services/adminService');
const conflictService = require('../services/conflictService');
const registrationService = require('../services/registrationService');
const catalogService = require('../services/catalogService');

async function listCourses(req, res) {
  const courses = await adminService.listCoursesForUser(req.user);
  const flash = req.session.flash;
  req.session.flash = null;
  res.render('admin/courseList', { title: 'Kursu pārvaldība', courses, flash });
}

async function newCourseForm(req, res) {
  const lookups = await adminService.getFormLookups();
  res.render('admin/courseForm', { title: 'Jauns kurss', course: null, lookups, selected: {} });
}

async function createCourse(req, res) {
  const course = await adminService.createCourse(req.body);
  if (!req.user.roleNames.includes('ADMINISTRATORS')) {
    await adminService.ensureInstructorLink(course.id, req.user.id);
  }
  req.session.flash = { type: 'success', message: 'Kurss izveidots kā melnraksts.' };
  res.redirect('/admin/courses');
}

async function editCourseForm(req, res) {
  const allowed = await adminService.canManageCourse(req.user, req.params.id);
  if (!allowed) return res.status(403).render('errors/forbidden', { title: 'Nav piekļuves' });
  const course = await catalogService.getCourseById(req.params.id);
  const lookups = await adminService.getFormLookups();
  const selected = {
    targetGroupIds: course.targetGroups.map((t) => t.targetGroupId),
    subjectIds: course.subjects.map((s) => s.subjectId),
    educationStageIds: course.educationStages.map((s) => s.educationStageId),
    moduleIds: course.modules.map((m) => m.moduleId),
    instructorIds: course.instructors.map((i) => i.userId),
  };
  res.render('admin/courseForm', { title: `Redigēt: ${course.name}`, course, lookups, selected });
}

async function updateCourse(req, res) {
  const allowed = await adminService.canManageCourse(req.user, req.params.id);
  if (!allowed) return res.status(403).render('errors/forbidden', { title: 'Nav piekļuves' });
  await adminService.updateCourse(req.params.id, req.body);
  req.session.flash = { type: 'success', message: 'Kurss atjaunots.' };
  res.redirect('/admin/courses');
}

async function publishCourse(req, res) {
  const allowed = await adminService.canManageCourse(req.user, req.params.id);
  if (!allowed) return res.status(403).render('errors/forbidden', { title: 'Nav piekļuves' });
  await adminService.publishCourse(req.params.id);
  req.session.flash = { type: 'success', message: 'Kurss publicēts katalogā.' };
  res.redirect('/admin/courses');
}

async function closeCourse(req, res) {
  const allowed = await adminService.canManageCourse(req.user, req.params.id);
  if (!allowed) return res.status(403).render('errors/forbidden', { title: 'Nav piekļuves' });
  await adminService.closeCourse(req.params.id);
  req.session.flash = { type: 'success', message: 'Kurss aizvērts pieteikšanai.' };
  res.redirect('/admin/courses');
}

async function listModules(req, res) {
  const modules = await adminService.listModules();
  const flash = req.session.flash;
  req.session.flash = null;
  res.render('admin/moduleList', { title: 'Moduļu pārvaldība', modules, flash });
}

async function newModuleForm(req, res) {
  const modules = await adminService.listModules();
  res.render('admin/moduleForm', { title: 'Jauns modulis', module: null, modules });
}

async function createModule(req, res) {
  await adminService.createModule(req.body);
  req.session.flash = { type: 'success', message: 'Modulis izveidots.' };
  res.redirect('/admin/modules');
}

async function editModuleForm(req, res) {
  const modules = await adminService.listModules();
  const module = modules.find((m) => m.id === Number(req.params.id));
  if (!module) return res.status(404).render('errors/not-found', { title: 'Modulis nav atrasts' });
  res.render('admin/moduleForm', { title: `Redigēt: ${module.name}`, module, modules: modules.filter((m) => m.id !== module.id) });
}

async function updateModule(req, res) {
  await adminService.updateModule(req.params.id, req.body);
  req.session.flash = { type: 'success', message: 'Modulis atjaunots.' };
  res.redirect('/admin/modules');
}

async function listSessions(req, res) {
  const sessions = await adminService.listSessionsForUser(req.user);
  const flash = req.session.flash;
  req.session.flash = null;
  res.render('admin/sessionList', { title: 'Norišu pārvaldība', sessions, flash, sessionRemainingCapacity: catalogService.sessionRemainingCapacity });
}

async function newSessionForm(req, res) {
  const lookups = await adminService.getFormLookups();
  const courses = (await adminService.listCoursesForUser(req.user)).filter((c) => c.status !== 'CANCELLED');
  res.render('admin/sessionForm', { title: 'Jauna norise', session: null, lookups, courses, selected: {} });
}

async function createSession(req, res) {
  const session = await adminService.createSession(req.body);
  req.session.flash = { type: 'success', message: 'Norise izveidota.' };
  res.redirect(`/admin/sessions/${session.id}`);
}

async function showSession(req, res) {
  const session = await adminService.getSessionById(req.params.id);
  if (!session) return res.status(404).render('errors/not-found', { title: 'Norise nav atrasta' });
  const conflicts = await conflictService.findConflictsForSession({
    startAt: session.startAt,
    endAt: session.endAt,
    targetGroupIds: session.targetGroups.map((t) => t.targetGroupId),
    excludeSessionId: session.id,
  });
  const flash = req.session.flash;
  req.session.flash = null;
  res.render('admin/sessionDetail', { title: 'Norise', session, conflicts, flash });
}

async function editSessionForm(req, res) {
  const lookups = await adminService.getFormLookups();
  const courses = await adminService.listCoursesForUser(req.user);
  const session = await adminService.getSessionById(req.params.id);
  if (!session) return res.status(404).render('errors/not-found', { title: 'Norise nav atrasta' });
  const selected = { targetGroupIds: session.targetGroups.map((t) => t.targetGroupId) };
  res.render('admin/sessionForm', { title: 'Redigēt norisi', session, lookups, courses, selected });
}

async function updateSession(req, res) {
  await adminService.updateSession(req.params.id, req.body);
  req.session.flash = { type: 'success', message: 'Norise atjaunota.' };
  res.redirect(`/admin/sessions/${req.params.id}`);
}

async function cancelSession(req, res) {
  await adminService.cancelSession(req.params.id);
  req.session.flash = { type: 'success', message: 'Norise atcelta.' };
  res.redirect('/admin/sessions');
}

async function setAttendance(req, res) {
  await registrationService.setAttendance(req.params.registrationId, req.body.attended || null);
  res.redirect(`/admin/sessions/${req.params.id}`);
}

async function approvalQueue(req, res) {
  const queue = await registrationService.listApprovalQueue();
  const flash = req.session.flash;
  req.session.flash = null;
  res.render('admin/approvalQueue', { title: 'Apstiprināšanas rinda', queue, flash });
}

async function approve(req, res) {
  await registrationService.approveRegistration(req.params.registrationId, req.user.id);
  req.session.flash = { type: 'success', message: 'Pieteikums apstiprināts.' };
  res.redirect('/admin/approvals');
}

async function reject(req, res) {
  await registrationService.rejectRegistration(req.params.registrationId, req.user.id);
  req.session.flash = { type: 'success', message: 'Pieteikums noraidīts.' };
  res.redirect('/admin/approvals');
}

module.exports = {
  listCourses, newCourseForm, createCourse, editCourseForm, updateCourse, publishCourse, closeCourse,
  listModules, newModuleForm, createModule, editModuleForm, updateModule,
  listSessions, newSessionForm, createSession, showSession, editSessionForm, updateSession, cancelSession, setAttendance,
  approvalQueue, approve, reject,
};
