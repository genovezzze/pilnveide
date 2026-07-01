const { findUserById, toSafeUser } = require('../services/authService');

async function attachUserToLocals(req, res, next) {
  if (req.session && req.session.userId) {
    const user = await findUserById(req.session.userId);
    req.user = toSafeUser(user);
  } else {
    req.user = null;
  }
  res.locals.currentUser = req.user;
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    req.session.flash = { type: 'error', message: 'Lūdzu, piesakieties sistēmā.' };
    return res.redirect('/login');
  }
  next();
}

function requireRole(...roleNames) {
  return (req, res, next) => {
    if (!req.user || !req.user.roleNames.some((r) => roleNames.includes(r))) {
      return res.status(403).render('errors/forbidden', { title: 'Nav piekļuves' });
    }
    next();
  };
}

module.exports = { attachUserToLocals, requireAuth, requireRole };
