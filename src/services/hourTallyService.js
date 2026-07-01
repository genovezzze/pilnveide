const prisma = require('../db/prisma');

const NORM_HOURS = Number(process.env.NORM_HOURS || 24);
const NORM_PERIOD_YEARS = Number(process.env.NORM_PERIOD_YEARS || 3);

async function getAttendedRegistrationsWithHours(where = {}) {
  return prisma.registration.findMany({
    where: { attended: 'YES', ...where },
    include: {
      module: true,
      user: { include: { institution: true } },
      session: true,
    },
  });
}

async function getTeacherHours(userId) {
  const rows = await getAttendedRegistrationsWithHours({ userId });
  return rows.reduce((sum, r) => sum + (r.module ? r.module.hours : 0), 0);
}

async function getHourQuotaReport() {
  const users = await prisma.user.findMany({
    include: {
      institution: true,
      roles: { include: { role: true } },
      registrations: {
        where: { attended: 'YES' },
        include: { module: true },
      },
    },
  });

  return users
    .filter((u) => u.roles.some((r) => r.role.name === 'PEDAGOGS'))
    .map((u) => {
      const totalHours = u.registrations.reduce((sum, r) => sum + (r.module ? r.module.hours : 0), 0);
      return {
        userId: u.id,
        name: u.name,
        institutionName: u.institution ? u.institution.name : null,
        totalHours,
        normHours: NORM_HOURS,
        remaining: Math.max(0, NORM_HOURS - totalHours),
        status: totalHours >= NORM_HOURS ? 'IZPILDĪTS' : totalHours > 0 ? 'DAĻĒJI' : 'NEIZPILDĪTS',
      };
    })
    .sort((a, b) => a.totalHours - b.totalHours);
}

module.exports = { getTeacherHours, getHourQuotaReport, NORM_HOURS, NORM_PERIOD_YEARS };
