const catalogService = require('../services/catalogService');

async function listCourses(req, res) {
  const lookups = await catalogService.listLookups();
  const courses = await catalogService.listPublishedCourses(req.query);
  res.render('catalog/courseList', {
    title: 'Kursu katalogs',
    courses,
    lookups,
    query: req.query,
    sessionRemainingCapacity: catalogService.sessionRemainingCapacity,
  });
}

async function showCourse(req, res) {
  const course = await catalogService.getCourseById(req.params.id);
  if (!course) return res.status(404).render('errors/not-found', { title: 'Kurss nav atrasts' });
  const flash = req.session.flash;
  req.session.flash = null;
  res.render('catalog/courseDetail', {
    title: course.name,
    course,
    flash,
    sessionRemainingCapacity: catalogService.sessionRemainingCapacity,
  });
}

module.exports = { listCourses, showCourse };
