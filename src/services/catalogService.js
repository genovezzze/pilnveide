const prisma = require('../db/prisma');

const courseListInclude = {
  provider: true,
  targetGroups: { include: { targetGroup: true } },
  subjects: { include: { subject: true } },
  educationStages: { include: { educationStage: true } },
  instructors: { include: { user: true } },
  modules: { include: { module: true } },
  sessions: { where: { status: { in: ['PLANNED', 'CONFIRMED'] } }, orderBy: { startAt: 'asc' }, include: { registrations: true } },
};

async function listPublishedCourses(filters = {}) {
  const where = { status: 'PUBLISHED' };
  if (filters.subjectId) where.subjects = { some: { subjectId: Number(filters.subjectId) } };
  if (filters.targetGroupId) where.targetGroups = { some: { targetGroupId: Number(filters.targetGroupId) } };
  if (filters.educationStageId) where.educationStages = { some: { educationStageId: Number(filters.educationStageId) } };
  if (filters.providerId) where.providerId = Number(filters.providerId);
  if (filters.q) where.name = { contains: filters.q };

  return prisma.course.findMany({ where, include: courseListInclude, orderBy: { name: 'asc' } });
}

async function getCourseById(id) {
  return prisma.course.findUnique({
    where: { id: Number(id) },
    include: {
      ...courseListInclude,
      sessions: {
        orderBy: { startAt: 'asc' },
        include: { registrations: true, instructor: true, targetGroups: { include: { targetGroup: true } }, module: true },
      },
    },
  });
}

async function getModuleById(id) {
  return prisma.module.findUnique({
    where: { id: Number(id) },
    include: {
      courses: { include: { course: true } },
      sessions: { include: { registrations: true, instructor: true } },
      prerequisite: true,
    },
  });
}

async function listLookups() {
  const [subjects, targetGroups, educationStages, providers] = await Promise.all([
    prisma.subject.findMany({ orderBy: { name: 'asc' } }),
    prisma.targetGroup.findMany({ orderBy: { name: 'asc' } }),
    prisma.educationStage.findMany({ orderBy: { name: 'asc' } }),
    prisma.provider.findMany({ orderBy: { name: 'asc' } }),
  ]);
  return { subjects, targetGroups, educationStages, providers };
}

function sessionRemainingCapacity(session) {
  if (session.capacity == null) return null;
  const held = session.registrations.filter((r) => ['SUBMITTED', 'APPROVED'].includes(r.status)).length;
  return session.capacity - held;
}

module.exports = { listPublishedCourses, getCourseById, getModuleById, listLookups, sessionRemainingCapacity };
