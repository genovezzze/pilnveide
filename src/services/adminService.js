const prisma = require('../db/prisma');

const fullCourseInclude = {
  provider: true,
  targetGroups: { include: { targetGroup: true } },
  subjects: { include: { subject: true } },
  educationStages: { include: { educationStage: true } },
  instructors: { include: { user: true } },
  modules: { include: { module: true } },
  sessions: { include: { registrations: true, instructor: true }, orderBy: { startAt: 'asc' } },
};

async function listCoursesForUser(user) {
  const where = user.roleNames.includes('ADMINISTRATORS') ? {} : { instructors: { some: { userId: user.id } } };
  return prisma.course.findMany({ where, include: fullCourseInclude, orderBy: { createdAt: 'desc' } });
}

async function canManageCourse(user, courseId) {
  if (user.roleNames.includes('ADMINISTRATORS')) return true;
  const link = await prisma.courseInstructor.findUnique({ where: { courseId_userId: { courseId: Number(courseId), userId: user.id } } });
  return Boolean(link);
}

async function getFormLookups() {
  const [providers, targetGroups, subjects, educationStages, modules, instructors] = await Promise.all([
    prisma.provider.findMany({ orderBy: { name: 'asc' } }),
    prisma.targetGroup.findMany({ orderBy: { name: 'asc' } }),
    prisma.subject.findMany({ orderBy: { name: 'asc' } }),
    prisma.educationStage.findMany({ orderBy: { name: 'asc' } }),
    prisma.module.findMany({ orderBy: { name: 'asc' } }),
    prisma.user.findMany({ where: { roles: { some: { role: { name: 'KURSU_VADITAJS' } } } }, orderBy: { name: 'asc' } }),
  ]);
  return { providers, targetGroups, subjects, educationStages, modules, instructors };
}

function toIdArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value.map(Number) : [Number(value)];
}

async function createCourse(data) {
  const course = await prisma.course.create({
    data: {
      name: data.name,
      type: data.type,
      totalHours: Number(data.totalHours),
      description: data.description || null,
      providerId: Number(data.providerId),
      totalCapacity: data.totalCapacity ? Number(data.totalCapacity) : null,
      requiresApproval: data.requiresApproval === 'on',
      certificateText: data.certificateText || null,
      status: 'DRAFT',
    },
  });
  await syncCourseRelations(course.id, data);
  return course;
}

async function updateCourse(courseId, data) {
  await prisma.course.update({
    where: { id: Number(courseId) },
    data: {
      name: data.name,
      type: data.type,
      totalHours: Number(data.totalHours),
      description: data.description || null,
      providerId: Number(data.providerId),
      totalCapacity: data.totalCapacity ? Number(data.totalCapacity) : null,
      requiresApproval: data.requiresApproval === 'on',
      certificateText: data.certificateText || null,
    },
  });
  await syncCourseRelations(courseId, data);
}

async function syncCourseRelations(courseId, data) {
  const id = Number(courseId);
  const targetGroupIds = toIdArray(data.targetGroupIds);
  const subjectIds = toIdArray(data.subjectIds);
  const educationStageIds = toIdArray(data.educationStageIds);
  const moduleIds = toIdArray(data.moduleIds);
  const instructorIds = toIdArray(data.instructorIds);

  await prisma.courseTargetGroup.deleteMany({ where: { courseId: id } });
  await prisma.courseSubject.deleteMany({ where: { courseId: id } });
  await prisma.courseEducationStage.deleteMany({ where: { courseId: id } });
  await prisma.courseModule.deleteMany({ where: { courseId: id } });
  await prisma.courseInstructor.deleteMany({ where: { courseId: id } });

  await Promise.all([
    ...targetGroupIds.map((tgId) => prisma.courseTargetGroup.create({ data: { courseId: id, targetGroupId: tgId } })),
    ...subjectIds.map((sId) => prisma.courseSubject.create({ data: { courseId: id, subjectId: sId } })),
    ...educationStageIds.map((esId) => prisma.courseEducationStage.create({ data: { courseId: id, educationStageId: esId } })),
    ...moduleIds.map((mId) => prisma.courseModule.create({ data: { courseId: id, moduleId: mId } })),
    ...instructorIds.map((uId) => prisma.courseInstructor.create({ data: { courseId: id, userId: uId } })),
  ]);
}

async function ensureInstructorLink(courseId, userId) {
  await prisma.courseInstructor.upsert({
    where: { courseId_userId: { courseId: Number(courseId), userId: Number(userId) } },
    update: {},
    create: { courseId: Number(courseId), userId: Number(userId) },
  });
}

async function publishCourse(courseId) {
  return prisma.course.update({ where: { id: Number(courseId) }, data: { status: 'PUBLISHED', publishedAt: new Date() } });
}

async function closeCourse(courseId) {
  return prisma.course.update({ where: { id: Number(courseId) }, data: { status: 'CLOSED' } });
}

async function listModules() {
  return prisma.module.findMany({ include: { courses: { include: { course: true } }, prerequisite: true }, orderBy: { name: 'asc' } });
}

async function createModule(data) {
  return prisma.module.create({
    data: {
      name: data.name,
      hours: Number(data.hours),
      standaloneAllowed: data.standaloneAllowed === 'on',
      prerequisiteId: data.prerequisiteId ? Number(data.prerequisiteId) : null,
    },
  });
}

async function updateModule(moduleId, data) {
  return prisma.module.update({
    where: { id: Number(moduleId) },
    data: {
      name: data.name,
      hours: Number(data.hours),
      standaloneAllowed: data.standaloneAllowed === 'on',
      prerequisiteId: data.prerequisiteId ? Number(data.prerequisiteId) : null,
    },
  });
}

async function listSessionsForUser(user) {
  const where = user.roleNames.includes('ADMINISTRATORS') ? {} : { instructorId: user.id };
  return prisma.session.findMany({
    where,
    include: { course: true, module: true, instructor: true, registrations: true, targetGroups: { include: { targetGroup: true } } },
    orderBy: { startAt: 'asc' },
  });
}

async function createSession(data) {
  const targetGroupIds = toIdArray(data.targetGroupIds);
  const session = await prisma.session.create({
    data: {
      courseId: data.courseId ? Number(data.courseId) : null,
      moduleId: data.moduleId ? Number(data.moduleId) : null,
      startAt: new Date(data.startAt),
      endAt: new Date(data.endAt),
      format: data.format,
      location: data.location || null,
      instructorId: data.instructorId ? Number(data.instructorId) : null,
      capacity: data.capacity ? Number(data.capacity) : null,
    },
  });
  await Promise.all(targetGroupIds.map((tgId) => prisma.sessionTargetGroup.create({ data: { sessionId: session.id, targetGroupId: tgId } })));
  return session;
}

async function updateSession(sessionId, data) {
  const id = Number(sessionId);
  const targetGroupIds = toIdArray(data.targetGroupIds);
  await prisma.session.update({
    where: { id },
    data: {
      courseId: data.courseId ? Number(data.courseId) : null,
      moduleId: data.moduleId ? Number(data.moduleId) : null,
      startAt: new Date(data.startAt),
      endAt: new Date(data.endAt),
      format: data.format,
      location: data.location || null,
      instructorId: data.instructorId ? Number(data.instructorId) : null,
      capacity: data.capacity ? Number(data.capacity) : null,
    },
  });
  await prisma.sessionTargetGroup.deleteMany({ where: { sessionId: id } });
  await Promise.all(targetGroupIds.map((tgId) => prisma.sessionTargetGroup.create({ data: { sessionId: id, targetGroupId: tgId } })));
}

async function cancelSession(sessionId) {
  return prisma.session.update({ where: { id: Number(sessionId) }, data: { status: 'CANCELLED' } });
}

async function getSessionById(sessionId) {
  return prisma.session.findUnique({
    where: { id: Number(sessionId) },
    include: {
      course: true,
      module: true,
      instructor: true,
      targetGroups: { include: { targetGroup: true } },
      registrations: { include: { user: { include: { institution: true } } } },
    },
  });
}

module.exports = {
  listCoursesForUser,
  canManageCourse,
  ensureInstructorLink,
  getFormLookups,
  createCourse,
  updateCourse,
  publishCourse,
  closeCourse,
  listModules,
  createModule,
  updateModule,
  listSessionsForUser,
  createSession,
  updateSession,
  cancelSession,
  getSessionById,
};
