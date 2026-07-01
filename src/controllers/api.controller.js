const prisma = require('../db/prisma');
const catalogService = require('../services/catalogService');
const conflictService = require('../services/conflictService');

async function sessionCapacity(req, res) {
  const session = await prisma.session.findUnique({ where: { id: Number(req.params.id) }, include: { registrations: true } });
  if (!session) return res.status(404).json({ error: 'Norise nav atrasta' });
  const remaining = catalogService.sessionRemainingCapacity(session);
  res.json({ capacity: session.capacity, remaining });
}

async function sessionConflicts(req, res) {
  const { startAt, endAt, excludeSessionId } = req.query;
  const targetGroupIds = [].concat(req.query.targetGroupIds || []).map(Number);
  if (!startAt || !endAt) return res.json({ conflicts: [] });
  const conflicts = await conflictService.findConflictsForSession({
    startAt: new Date(startAt),
    endAt: new Date(endAt),
    targetGroupIds,
    excludeSessionId,
  });
  res.json({ conflicts });
}

module.exports = { sessionCapacity, sessionConflicts };
