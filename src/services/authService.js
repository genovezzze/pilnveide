const bcrypt = require('bcryptjs');
const prisma = require('../db/prisma');

const userInclude = {
  institution: true,
  roles: { include: { role: true } },
  subjects: { include: { subject: true } },
  educationStages: { include: { educationStage: true } },
};

function toSafeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    position: user.position,
    institution: user.institution,
    roleNames: user.roles.map((r) => r.role.name),
    subjects: user.subjects.map((s) => s.subject),
    educationStages: user.educationStages.map((s) => s.educationStage),
  };
}

async function findUserByEmail(email) {
  return prisma.user.findUnique({ where: { email }, include: userInclude });
}

async function findUserById(id) {
  return prisma.user.findUnique({ where: { id }, include: userInclude });
}

async function verifyPassword(user, plainPassword) {
  return bcrypt.compare(plainPassword, user.passwordHash);
}

async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 10);
}

module.exports = { findUserByEmail, findUserById, verifyPassword, hashPassword, toSafeUser };
