const registrationService = require('../services/registrationService');

async function create(req, res) {
  try {
    await registrationService.registerUserForSession(req.user.id, req.body.sessionId);
    req.session.flash = { type: 'success', message: 'Pieteikums iesniegts.' };
  } catch (err) {
    req.session.flash = { type: 'error', message: err.message };
  }
  res.redirect(req.body.returnTo || '/my/registrations');
}

async function cancel(req, res) {
  try {
    await registrationService.cancelRegistration(req.params.id, req.user.id);
    req.session.flash = { type: 'success', message: 'Pieteikums atcelts.' };
  } catch (err) {
    req.session.flash = { type: 'error', message: err.message };
  }
  res.redirect('/my/registrations');
}

async function myRegistrations(req, res) {
  const registrations = await registrationService.listMyRegistrations(req.user.id);
  const flash = req.session.flash;
  req.session.flash = null;
  res.render('catalog/myRegistrations', { title: 'Mani pieteikumi', registrations, flash });
}

module.exports = { create, cancel, myRegistrations };
