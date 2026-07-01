const reportService = require('../services/reportService');
const conflictService = require('../services/conflictService');
const hourTallyService = require('../services/hourTallyService');

function genericView(getRows, columns, title) {
  return async (req, res) => {
    const rows = await getRows();
    res.render('reports/genericTable', { title, rows, columns });
  };
}

const byCourse = genericView(reportService.byCourse, [
  { key: 'label', title: 'Kurss' },
  { key: 'providerName', title: 'Nodrošinātājs' },
  { key: 'status', title: 'Statuss' },
  { key: 'count', title: 'Pieteikumu skaits' },
  { key: 'hours', title: 'Uzkrātās stundas (kopā)' },
], 'Pārskats: pa kursiem');

const byTeacher = genericView(reportService.byTeacher, [
  { key: 'label', title: 'Pedagogs' },
  { key: 'institutionName', title: 'Iestāde' },
  { key: 'count', title: 'Pieteikumu skaits' },
  { key: 'hours', title: 'Uzkrātās stundas' },
], 'Pārskats: pa pedagogiem');

const byInstitution = genericView(reportService.byInstitution, [
  { key: 'label', title: 'Iestāde' },
  { key: 'teacherCount', title: 'Pedagogu skaits' },
  { key: 'count', title: 'Pieteikumu skaits' },
  { key: 'hours', title: 'Uzkrātās stundas (kopā)' },
], 'Pārskats: pa izglītības iestādēm');

const bySubject = genericView(reportService.bySubject, [
  { key: 'label', title: 'Priekšmets / joma' },
  { key: 'teacherCount', title: 'Pedagogu skaits' },
  { key: 'count', title: 'Pieteikumu skaits' },
  { key: 'hours', title: 'Uzkrātās stundas' },
], 'Pārskats: pa mācību priekšmetiem');

const byEducationStage = genericView(reportService.byEducationStage, [
  { key: 'label', title: 'Izglītības posms' },
  { key: 'teacherCount', title: 'Pedagogu skaits' },
  { key: 'count', title: 'Pieteikumu skaits' },
  { key: 'hours', title: 'Uzkrātās stundas' },
], 'Pārskats: pa izglītības posmiem');

const byInstructor = genericView(reportService.byInstructor, [
  { key: 'label', title: 'Kursu vadītājs' },
  { key: 'sessionCount', title: 'Norišu skaits' },
  { key: 'count', title: 'Kopējais dalībnieku skaits' },
], 'Pārskats: pa kursu vadītājiem');

const byMonth = genericView(reportService.byMonth, [
  { key: 'label', title: 'Mēnesis' },
  { key: 'sessionCount', title: 'Norišu skaits' },
  { key: 'hours', title: 'Reģistrēto dalībnieku skaits' },
  { key: 'targetGroupNames', title: 'Mērķgrupas' },
], 'Pārskats: pa mēnešiem');

async function byDate(req, res) {
  const rows = await reportService.byDate(req.query);
  res.render('reports/byDate', { title: 'Pārskats: pa konkrētiem datumiem', rows, query: req.query });
}

async function conflicts(req, res) {
  const rows = await conflictService.findAllConflicts();
  res.render('reports/conflicts', { title: 'Konfliktu / pārklāšanās analīze', rows });
}

const workload = genericView(reportService.workload, [
  { key: 'month', title: 'Mēnesis' },
  { key: 'targetGroup', title: 'Mērķgrupa' },
  { key: 'hours', title: 'Reģistrēto dalībnieku skaits' },
], 'Noslodzes skats');

async function hourQuota(req, res) {
  const rows = await hourTallyService.getHourQuotaReport();
  res.render('reports/hourQuota', { title: 'Stundu uzskaite / normas izpilde', rows, normHours: hourTallyService.NORM_HOURS, normPeriodYears: hourTallyService.NORM_PERIOD_YEARS });
}

async function demand(req, res) {
  const rows = await reportService.demandAnalysis();
  res.render('reports/demand', { title: 'Pieprasījuma analīze', rows });
}

const providers = genericView(reportService.byProvider, [
  { key: 'label', title: 'Nodrošinātājs' },
  { key: 'type', title: 'Veids' },
  { key: 'courseCount', title: 'Kursu skaits' },
  { key: 'targetGroupCount', title: 'Unikālas mērķgrupas' },
  { key: 'subjectCount', title: 'Unikāli priekšmeti' },
  { key: 'hours', title: 'Reģistrēto dalībnieku skaits' },
], 'Nodrošinātāju salīdzinājums');

module.exports = { byCourse, byTeacher, byInstitution, bySubject, byEducationStage, byInstructor, byMonth, byDate, conflicts, workload, hourQuota, demand, providers };
