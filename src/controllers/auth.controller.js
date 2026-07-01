const { findUserByEmail, verifyPassword } = require('../services/authService');

function showLogin(req, res) {
  const flash = req.session.flash;
  req.session.flash = null;
  res.render('auth/login', { title: 'Pieslēgšanās', flash });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await findUserByEmail(email);
  if (!user || !(await verifyPassword(user, password))) {
    return res.render('auth/login', { title: 'Pieslēgšanās', flash: { type: 'error', message: 'Nepareizs e-pasts vai parole.' } });
  }
  req.session.userId = user.id;
  res.redirect('/');
}

function logout(req, res) {
  req.session.destroy(() => res.redirect('/login'));
}

module.exports = { showLogin, login, logout };
