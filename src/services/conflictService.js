const prisma = require('../db/prisma');

function courseOrModuleName(session) {
  return session.course ? session.course.name : session.module ? session.module.name : '(nezināms)';
}

async function findConflictsForSession({ startAt, endAt, targetGroupIds, excludeSessionId }) {
  const candidates = await prisma.session.findMany({
    where: {
      id: excludeSessionId ? { not: Number(excludeSessionId) } : undefined,
      status: { not: 'CANCELLED' },
      startAt: { lt: endAt },
      endAt: { gt: startAt },
    },
    include: {
      course: { include: { provider: true } },
      module: true,
      targetGroups: { include: { targetGroup: true } },
    },
  });

  const wantedIds = new Set((targetGroupIds || []).map(Number));

  return candidates
    .map((session) => {
      const sharedGroups = session.targetGroups
        .map((stg) => stg.targetGroup)
        .filter((tg) => wantedIds.has(tg.id));
      return { session, sharedGroups };
    })
    .filter((c) => c.sharedGroups.length > 0)
    .map((c) => ({
      sessionId: c.session.id,
      name: courseOrModuleName(c.session),
      providerName: c.session.course && c.session.course.provider ? c.session.course.provider.name : null,
      startAt: c.session.startAt,
      endAt: c.session.endAt,
      sharedGroupNames: c.sharedGroups.map((g) => g.name),
    }));
}

async function findAllConflicts() {
  const sessions = await prisma.session.findMany({
    where: { status: { not: 'CANCELLED' } },
    include: {
      course: { include: { provider: true } },
      module: true,
      targetGroups: { include: { targetGroup: true } },
    },
    orderBy: { startAt: 'asc' },
  });

  const conflicts = [];
  for (let i = 0; i < sessions.length; i += 1) {
    for (let j = i + 1; j < sessions.length; j += 1) {
      const a = sessions[i];
      const b = sessions[j];
      const overlaps = a.startAt < b.endAt && a.endAt > b.startAt;
      if (!overlaps) continue;
      const aGroupIds = new Set(a.targetGroups.map((t) => t.targetGroupId));
      const sharedGroups = b.targetGroups.map((t) => t.targetGroup).filter((tg) => aGroupIds.has(tg.id));
      if (sharedGroups.length === 0) continue;
      conflicts.push({
        a: { id: a.id, name: courseOrModuleName(a), startAt: a.startAt, endAt: a.endAt, providerName: a.course && a.course.provider ? a.course.provider.name : null },
        b: { id: b.id, name: courseOrModuleName(b), startAt: b.startAt, endAt: b.endAt, providerName: b.course && b.course.provider ? b.course.provider.name : null },
        sharedGroupNames: sharedGroups.map((g) => g.name),
      });
    }
  }
  return conflicts;
}

module.exports = { findConflictsForSession, findAllConflicts };
