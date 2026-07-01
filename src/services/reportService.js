const dayjs = require('dayjs');
const prisma = require('../db/prisma');

const registrationInclude = {
  user: {
    include: {
      institution: true,
      subjects: { include: { subject: true } },
      educationStages: { include: { educationStage: true } },
    },
  },
  session: {
    include: {
      instructor: true,
      course: { include: { provider: true, subjects: { include: { subject: true } }, educationStages: { include: { educationStage: true } } } },
      module: true,
    },
  },
  module: true,
  course: true,
};

async function getAllRegistrations() {
  return prisma.registration.findMany({ include: registrationInclude });
}

function bump(map, key, label, extra = {}) {
  if (!map.has(key)) {
    map.set(key, { key, label, count: 0, hours: 0, ...extra });
  }
  const row = map.get(key);
  row.count += 1;
  return row;
}

async function byCourse() {
  const regs = await getAllRegistrations();
  const map = new Map();
  for (const r of regs) {
    if (!r.course) continue;
    const row = bump(map, r.course.id, r.course.name, { providerName: r.course.provider ? r.course.provider.name : null, status: r.course.status });
    row.hours += r.module ? r.module.hours : 0;
  }
  return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
}

async function byTeacher() {
  const regs = await getAllRegistrations();
  const map = new Map();
  for (const r of regs) {
    const row = bump(map, r.user.id, r.user.name, { institutionName: r.user.institution ? r.user.institution.name : null });
    if (r.attended === 'YES') row.hours += r.module ? r.module.hours : 0;
  }
  return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
}

async function byInstitution() {
  const regs = await getAllRegistrations();
  const map = new Map();
  for (const r of regs) {
    const inst = r.user.institution;
    const key = inst ? inst.id : 'none';
    const row = bump(map, key, inst ? inst.name : 'Nav norādīta iestāde', { teacherIds: new Set() });
    row.teacherIds.add(r.user.id);
    if (r.attended === 'YES') row.hours += r.module ? r.module.hours : 0;
  }
  return [...map.values()]
    .map((row) => ({ ...row, teacherCount: row.teacherIds.size, teacherIds: undefined }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

async function bySubject() {
  const regs = await getAllRegistrations();
  const map = new Map();
  for (const r of regs) {
    const subjects = r.course && r.course.subjects.length ? r.course.subjects.map((s) => s.subject) : [{ id: 'none', name: 'Nav norādīts priekšmets' }];
    for (const subj of subjects) {
      const row = bump(map, subj.id, subj.name, { teacherIds: new Set() });
      row.teacherIds.add(r.user.id);
      if (r.attended === 'YES') row.hours += r.module ? r.module.hours : 0;
    }
  }
  return [...map.values()]
    .map((row) => ({ ...row, teacherCount: row.teacherIds.size, teacherIds: undefined }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

async function byEducationStage() {
  const regs = await getAllRegistrations();
  const map = new Map();
  for (const r of regs) {
    const stages = r.course && r.course.educationStages.length ? r.course.educationStages.map((s) => s.educationStage) : [{ id: 'none', name: 'Nav norādīts posms' }];
    for (const stage of stages) {
      const row = bump(map, stage.id, stage.name, { teacherIds: new Set() });
      row.teacherIds.add(r.user.id);
      if (r.attended === 'YES') row.hours += r.module ? r.module.hours : 0;
    }
  }
  return [...map.values()]
    .map((row) => ({ ...row, teacherCount: row.teacherIds.size, teacherIds: undefined }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

async function byInstructor() {
  const regs = await getAllRegistrations();
  const map = new Map();
  for (const r of regs) {
    const instructor = r.session.instructor;
    const key = instructor ? instructor.id : 'none';
    const row = bump(map, key, instructor ? instructor.name : 'Nav norādīts vadītājs', { sessionIds: new Set() });
    row.sessionIds.add(r.session.id);
  }
  return [...map.values()]
    .map((row) => ({ ...row, sessionCount: row.sessionIds.size, sessionIds: undefined }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

async function listSessionsInRange(filters = {}) {
  const where = { status: { not: 'CANCELLED' } };
  if (filters.from) where.startAt = { gte: new Date(filters.from) };
  if (filters.to) where.endAt = { ...(where.endAt || {}), lte: new Date(filters.to) };
  return prisma.session.findMany({
    where,
    include: {
      course: { include: { provider: true } },
      module: true,
      instructor: true,
      targetGroups: { include: { targetGroup: true } },
      registrations: true,
    },
    orderBy: { startAt: 'asc' },
  });
}

async function byMonth() {
  const sessions = await listSessionsInRange();
  const map = new Map();
  for (const s of sessions) {
    const key = dayjs(s.startAt).format('YYYY-MM');
    const label = dayjs(s.startAt).format('YYYY. gada MMMM');
    const row = bump(map, key, label, { targetGroups: new Set() });
    row.sessionCount = (row.sessionCount || 0) + 1;
    row.hours += s.registrations.filter((r) => r.status === 'APPROVED' || r.status === 'SUBMITTED').length;
    s.targetGroups.forEach((tg) => row.targetGroups.add(tg.targetGroup.name));
  }
  return [...map.values()]
    .map((row) => ({ ...row, targetGroupNames: [...row.targetGroups].join(', '), targetGroups: undefined }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

async function byDate(filters = {}) {
  const sessions = await listSessionsInRange(filters);
  return sessions.map((s) => ({
    sessionId: s.id,
    name: s.course ? s.course.name : s.module ? s.module.name : '(nezināms)',
    startAt: s.startAt,
    endAt: s.endAt,
    format: s.format,
    location: s.location,
    instructorName: s.instructor ? s.instructor.name : null,
    providerName: s.course && s.course.provider ? s.course.provider.name : null,
    capacity: s.capacity,
    registeredCount: s.registrations.filter((r) => ['SUBMITTED', 'APPROVED'].includes(r.status)).length,
    targetGroupNames: s.targetGroups.map((t) => t.targetGroup.name).join(', '),
  }));
}

async function workload() {
  const sessions = await listSessionsInRange();
  const map = new Map();
  for (const s of sessions) {
    const monthKey = dayjs(s.startAt).format('YYYY-MM');
    for (const tg of s.targetGroups) {
      const key = `${monthKey}::${tg.targetGroup.name}`;
      const row = bump(map, key, `${dayjs(s.startAt).format('YYYY. gada MMMM')} — ${tg.targetGroup.name}`, { month: monthKey, targetGroup: tg.targetGroup.name });
      row.hours += s.registrations.filter((r) => ['SUBMITTED', 'APPROVED'].includes(r.status)).length;
    }
  }
  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month) || a.targetGroup.localeCompare(b.targetGroup));
}

async function demandAnalysis() {
  const sessions = await listSessionsInRange();
  return sessions.map((s) => {
    const approved = s.registrations.filter((r) => r.status === 'APPROVED').length;
    const submitted = s.registrations.filter((r) => r.status === 'SUBMITTED').length;
    const waitlisted = s.registrations.filter((r) => r.status === 'WAITLISTED').length;
    const held = approved + submitted;
    const fillRate = s.capacity ? Math.round((held / s.capacity) * 100) : null;
    return {
      sessionId: s.id,
      name: s.course ? s.course.name : s.module ? s.module.name : '(nezināms)',
      startAt: s.startAt,
      capacity: s.capacity,
      held,
      fillRate,
      waitlisted,
    };
  }).sort((a, b) => (b.fillRate || 0) - (a.fillRate || 0));
}

async function byProvider() {
  const courses = await prisma.course.findMany({
    include: { provider: true, sessions: { include: { registrations: true } }, targetGroups: { include: { targetGroup: true } }, subjects: { include: { subject: true } } },
  });
  const map = new Map();
  for (const c of courses) {
    const row = bump(map, c.provider.id, c.provider.name, { courseIds: new Set(), targetGroups: new Set(), subjects: new Set(), type: c.provider.type });
    row.courseIds.add(c.id);
    c.targetGroups.forEach((tg) => row.targetGroups.add(tg.targetGroup.name));
    c.subjects.forEach((s) => row.subjects.add(s.subject.name));
    for (const s of c.sessions) {
      row.hours += s.registrations.filter((r) => ['SUBMITTED', 'APPROVED'].includes(r.status)).length;
    }
  }
  return [...map.values()].map((row) => ({
    ...row,
    courseCount: row.courseIds.size,
    targetGroupCount: row.targetGroups.size,
    subjectCount: row.subjects.size,
    courseIds: undefined,
    targetGroups: undefined,
    subjects: undefined,
  })).sort((a, b) => a.label.localeCompare(b.label));
}

module.exports = {
  byCourse,
  byTeacher,
  byInstitution,
  bySubject,
  byEducationStage,
  byInstructor,
  byMonth,
  byDate,
  workload,
  demandAnalysis,
  byProvider,
};
