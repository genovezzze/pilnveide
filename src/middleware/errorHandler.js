function notFoundHandler(req, res) {
  res.status(404).render('errors/not-found', { title: 'Nav atrasts' });
}

function errorHandler(err, req, res, _next) {
  console.error(err);
  res.status(500).render('errors/server-error', { title: 'Kļūda', message: err.message });
}

module.exports = { notFoundHandler, errorHandler };
