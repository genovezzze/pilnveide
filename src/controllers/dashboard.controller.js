const prisma = require('../db/prisma');
const registrationService = require('../services/registrationService');
const hourTallyService = require('../services/hourTallyService');

async function myDashboard(req, res) {
  const registrations = await registrationService.listMyRegistrations(req.user.id);
  const totalHours = await hourTallyService.getTeacherHours(req.user.id);
  res.render('dashboard/myPath', {
    title: 'Mana pilnveides ceļa karte',
    registrations,
    totalHours,
    normHours: hourTallyService.NORM_HOURS,
    normPeriodYears: hourTallyService.NORM_PERIOD_YEARS,
  });
}

async function schoolOverview(req, res) {
  const institutionId = Number(req.params.institutionId);
  if (req.user.institution && req.user.institution.id !== institutionId && !req.user.roleNames.includes('ADMINISTRATORS')) {
    return res.status(403).render('errors/forbidden', { title: 'Nav piekļuves' });
  }
  const institution = await prisma.institution.findUnique({ where: { id: institutionId } });
  if (!institution) return res.status(404).render('errors/not-found', { title: 'Iestāde nav atrasta' });

  const teachers = await prisma.user.findMany({
    where: { institutionId, roles: { some: { role: { name: 'PEDAGOGS' } } } },
    include: { registrations: { include: { module: true, session: { include: { course: true } } } } },
    orderBy: { name: 'asc' },
  });

  const rows = teachers.map((t) => {
    const attendedHours = t.registrations.filter((r) => r.attended === 'YES').reduce((sum, r) => sum + (r.module ? r.module.hours : 0), 0);
    const activeRegistrations = t.registrations.filter((r) => ['SUBMITTED', 'APPROVED', 'WAITLISTED'].includes(r.status));
    return {
      id: t.id,
      name: t.name,
      totalHours: attendedHours,
      remaining: Math.max(0, hourTallyService.NORM_HOURS - attendedHours),
      status: attendedHours >= hourTallyService.NORM_HOURS ? 'IZPILDĪTS' : attendedHours > 0 ? 'DAĻĒJI' : 'NEIZPILDĪTS',
      activeCourses: activeRegistrations.map((r) => (r.session && r.session.course ? r.session.course.name : '')).filter(Boolean),
    };
  });

  res.render('dashboard/schoolOverview', { title: `Pārskats: ${institution.name}`, institution, rows, normHours: hourTallyService.NORM_HOURS });
}

module.exports = { myDashboard, schoolOverview };
