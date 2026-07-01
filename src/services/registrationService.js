const prisma = require('../db/prisma');

const HOLDING_STATUSES = ['SUBMITTED', 'APPROVED'];

async function getSessionWithCourseOrModule(sessionId) {
  return prisma.session.findUnique({
    where: { id: Number(sessionId) },
    include: { course: true, module: true, registrations: true },
  });
}

function countHeldSeats(session) {
  return session.registrations.filter((r) => HOLDING_STATUSES.includes(r.status)).length;
}

async function registerUserForSession(userId, sessionId) {
  const session = await getSessionWithCourseOrModule(sessionId);
  if (!session) throw new Error('Norise netika atrasta.');
  if (session.status === 'CANCELLED' || session.status === 'FINISHED') {
    throw new Error('Šai norisei nevar pieteikties — tā ir atcelta vai jau noslēgusies.');
  }

  const existing = await prisma.registration.findFirst({
    where: { userId, sessionId: session.id, status: { notIn: ['CANCELLED', 'REJECTED'] } },
  });
  if (existing) throw new Error('Jūs šai norisei jau esat pieteicies.');

  const requiresApproval = session.course ? session.course.requiresApproval : false;
  const isFull = session.capacity != null && countHeldSeats(session) >= session.capacity;

  let status;
  if (isFull) {
    status = 'WAITLISTED';
  } else if (requiresApproval) {
    status = 'SUBMITTED';
  } else {
    status = 'APPROVED';
  }

  return prisma.registration.create({
    data: {
      userId,
      sessionId: session.id,
      courseId: session.courseId,
      moduleId: session.moduleId,
      status,
    },
  });
}

async function promoteNextWaitlisted(sessionId) {
  const session = await getSessionWithCourseOrModule(sessionId);
  if (!session) return;
  const next = await prisma.registration.findFirst({
    where: { sessionId: session.id, status: 'WAITLISTED' },
    orderBy: { registeredAt: 'asc' },
  });
  if (!next) return;
  const requiresApproval = session.course ? session.course.requiresApproval : false;
  await prisma.registration.update({
    where: { id: next.id },
    data: { status: requiresApproval ? 'SUBMITTED' : 'APPROVED' },
  });
}

async function cancelRegistration(registrationId, actingUserId) {
  const reg = await prisma.registration.findUnique({ where: { id: Number(registrationId) } });
  if (!reg) throw new Error('Pieteikums netika atrasts.');
  if (reg.userId !== actingUserId) throw new Error('Nav tiesību atcelt šo pieteikumu.');
  await prisma.registration.update({ where: { id: reg.id }, data: { status: 'CANCELLED' } });
  await promoteNextWaitlisted(reg.sessionId);
}

async function approveRegistration(registrationId, approverId) {
  const reg = await prisma.registration.update({
    where: { id: Number(registrationId) },
    data: { status: 'APPROVED', approverId },
  });
  return reg;
}

async function rejectRegistration(registrationId, approverId) {
  const reg = await prisma.registration.update({
    where: { id: Number(registrationId) },
    data: { status: 'REJECTED', approverId },
  });
  await promoteNextWaitlisted(reg.sessionId);
  return reg;
}

async function setAttendance(registrationId, attended) {
  return prisma.registration.update({ where: { id: Number(registrationId) }, data: { attended } });
}

async function listApprovalQueue() {
  return prisma.registration.findMany({
    where: { status: 'SUBMITTED' },
    include: {
      user: { include: { institution: true } },
      session: { include: { course: true, module: true } },
    },
    orderBy: { registeredAt: 'asc' },
  });
}

async function listMyRegistrations(userId) {
  return prisma.registration.findMany({
    where: { userId },
    include: {
      session: { include: { course: true, module: true, instructor: true } },
    },
    orderBy: { registeredAt: 'desc' },
  });
}

module.exports = {
  registerUserForSession,
  cancelRegistration,
  approveRegistration,
  rejectRegistration,
  setAttendance,
  listApprovalQueue,
  listMyRegistrations,
  promoteNextWaitlisted,
};
