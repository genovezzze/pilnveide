const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const dayjs = require('dayjs');

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Parole123';

async function clearAll() {
  // Dzēšam FK-drošā secībā (no bērniem uz vecākiem).
  await prisma.registration.deleteMany();
  await prisma.sessionTargetGroup.deleteMany();
  await prisma.session.deleteMany();
  await prisma.courseInstructor.deleteMany();
  await prisma.courseEducationStage.deleteMany();
  await prisma.courseSubject.deleteMany();
  await prisma.courseTargetGroup.deleteMany();
  await prisma.courseModule.deleteMany();
  await prisma.module.deleteMany();
  await prisma.course.deleteMany();
  await prisma.provider.deleteMany();
  await prisma.userEducationStage.deleteMany();
  await prisma.userSubject.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.user.deleteMany();
  await prisma.institution.deleteMany();
  await prisma.role.deleteMany();
  await prisma.targetGroup.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.educationStage.deleteMany();
}

async function main() {
  console.log('Notīrām esošos datus...');
  await clearAll();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  console.log('Veidojam uzziņu tabulas...');
  const targetGroupNames = [
    'Pirmsskola',
    'Pirmsskola + sākumskola',
    'Sākumskola',
    'Pamatskola',
    'Vidusskola',
    'Atbalsta personāls',
    'Interešu izglītība',
    'Vadības komandas',
    'Jauktas grupas',
  ];
  const targetGroups = {};
  for (const name of targetGroupNames) {
    targetGroups[name] = await prisma.targetGroup.create({ data: { name } });
  }

  const subjectNames = [
    'Latviešu valoda',
    'Matemātika',
    'Dabaszinības',
    'Svešvalodas',
    'STEM / IT',
    'Sociāli emocionālā audzināšana',
    'Iekļaujošā izglītība',
    'Vadības kompetences',
  ];
  const subjects = {};
  for (const name of subjectNames) {
    subjects[name] = await prisma.subject.create({ data: { name } });
  }

  const stageNames = ['Pirmsskola', 'Sākumskola', 'Pamatskola', 'Vidusskola'];
  const stages = {};
  for (const name of stageNames) {
    stages[name] = await prisma.educationStage.create({ data: { name } });
  }

  for (const name of ['PEDAGOGS', 'ADMINISTRATORS', 'KURSU_VADITAJS']) {
    await prisma.role.create({ data: { name } });
  }
  const roles = {
    PEDAGOGS: await prisma.role.findUnique({ where: { name: 'PEDAGOGS' } }),
    ADMINISTRATORS: await prisma.role.findUnique({ where: { name: 'ADMINISTRATORS' } }),
    KURSU_VADITAJS: await prisma.role.findUnique({ where: { name: 'KURSU_VADITAJS' } }),
  };

  console.log('Veidojam iestādes un nodrošinātājus...');
  const institutions = {
    v1: await prisma.institution.create({ data: { name: 'Ventspils 1. pamatskola', type: 'SCHOOL', contact: 'v1skola@ventspils.lv' } }),
    v2: await prisma.institution.create({ data: { name: 'Ventspils Centra sākumskola', type: 'SCHOOL', contact: 'centra@ventspils.lv' } }),
    v3: await prisma.institution.create({ data: { name: 'Ventspils Valsts 1. gimnāzija', type: 'SCHOOL', contact: 'gimnazija@ventspils.lv' } }),
    pii: await prisma.institution.create({ data: { name: 'PII "Bitīte"', type: 'PRESCHOOL', contact: 'bitite@ventspils.lv' } }),
    interesu: await prisma.institution.create({ data: { name: 'Ventspils Jaunrades nams', type: 'INTEREST_ED', contact: 'jaunrade@ventspils.lv' } }),
  };

  const providers = {
    izm: await prisma.provider.create({ data: { name: 'Ventspils Izglītības pārvalde', type: 'INTERNAL' } }),
    metod: await prisma.provider.create({ data: { name: 'Ventspils Metodiskais centrs', type: 'INTERNAL' } }),
    viaa: await prisma.provider.create({ data: { name: 'VIAA', type: 'EXTERNAL' } }),
    privatais: await prisma.provider.create({ data: { name: 'SIA "Mācību Risinājumi"', type: 'EXTERNAL' } }),
  };

  console.log('Veidojam lietotājus...');
  async function createUser({ name, email, position, institutionId, roleNames, subjectNames = [], stageNames = [] }) {
    const user = await prisma.user.create({
      data: { name, email, passwordHash, position, institutionId },
    });
    for (const roleName of roleNames) {
      await prisma.userRole.create({ data: { userId: user.id, roleId: roles[roleName].id } });
    }
    for (const sName of subjectNames) {
      await prisma.userSubject.create({ data: { userId: user.id, subjectId: subjects[sName].id } });
    }
    for (const stName of stageNames) {
      await prisma.userEducationStage.create({ data: { userId: user.id, educationStageId: stages[stName].id } });
    }
    return user;
  }

  const admin1 = await createUser({
    name: 'Ilze Kalniņa', email: 'admin@ventspils.lv', position: 'PPP administratore',
    roleNames: ['ADMINISTRATORS'],
  });
  const admin2 = await createUser({
    name: 'Juris Bērziņš', email: 'juris.berzins@ventspils.lv', position: 'IZM metodiķis',
    roleNames: ['ADMINISTRATORS'],
  });

  const vad1 = await createUser({
    name: 'Sandra Ozola', email: 'sandra.ozola@metodcentrs.lv', position: 'Lektore',
    roleNames: ['KURSU_VADITAJS'], subjectNames: ['STEM / IT'],
  });
  const vad2 = await createUser({
    name: 'Andris Liepa', email: 'andris.liepa@viaa.gov.lv', position: 'VIAA eksperts',
    roleNames: ['KURSU_VADITAJS'], subjectNames: ['Vadības kompetences'],
  });
  const vad3 = await createUser({
    name: 'Zane Krūmiņa', email: 'zane.krumina@macibu-risinajumi.lv', position: 'Trenere',
    roleNames: ['KURSU_VADITAJS'], subjectNames: ['Sociāli emocionālā audzināšana', 'Iekļaujošā izglītība'],
  });

  const teacherDefs = [
    { name: 'Baiba Vītola', inst: 'v1', subj: ['Latviešu valoda'], stage: ['Pamatskola'] },
    { name: 'Kristaps Ābele', inst: 'v1', subj: ['Matemātika'], stage: ['Pamatskola', 'Vidusskola'] },
    { name: 'Anna Freimane', inst: 'v2', subj: ['Dabaszinības'], stage: ['Sākumskola'] },
    { name: 'Māris Zariņš', inst: 'v2', subj: ['STEM / IT'], stage: ['Sākumskola', 'Pamatskola'] },
    { name: 'Laura Jansone', inst: 'v3', subj: ['Svešvalodas'], stage: ['Vidusskola'] },
    { name: 'Toms Kļaviņš', inst: 'v3', subj: ['Vadības kompetences'], stage: ['Vidusskola'] },
    { name: 'Inese Bite', inst: 'pii', subj: ['Sociāli emocionālā audzināšana'], stage: ['Pirmsskola'] },
    { name: 'Gunta Pētersone', inst: 'pii', subj: ['Iekļaujošā izglītība'], stage: ['Pirmsskola'] },
    { name: 'Roberts Eglītis', inst: 'interesu', subj: ['STEM / IT'], stage: [] },
    { name: 'Elīna Skujiņa', inst: 'v1', subj: ['Iekļaujošā izglītība'], stage: ['Pamatskola'] },
  ];
  const teachers = [];
  for (const t of teacherDefs) {
    const emailLocal = t.name.toLowerCase().replace(/\s+/g, '.').replace(/[āčēģīķļņšūž]/g, (c) => ({ā:'a',č:'c',ē:'e',ģ:'g',ī:'i',ķ:'k',ļ:'l',ņ:'n',š:'s',ū:'u',ž:'z'}[c] || c));
    const user = await createUser({
      name: t.name,
      email: `${emailLocal}@izglitiba.ventspils.lv`,
      position: 'Pedagogs',
      institutionId: institutions[t.inst].id,
      roleNames: ['PEDAGOGS'],
      subjectNames: t.subj,
      stageNames: t.stage,
    });
    teachers.push(user);
  }

  console.log('Veidojam moduļus...');
  const modDigitStandalone = await prisma.module.create({ data: { name: 'Digitālo rīku ievads', hours: 6, standaloneAllowed: true } });
  const modDigitAdvanced = await prisma.module.create({ data: { name: 'Digitālie rīki: padziļināti', hours: 6, standaloneAllowed: false, prerequisiteId: modDigitStandalone.id } });
  const modAssess = await prisma.module.create({ data: { name: 'Vērtēšanas metodika', hours: 8, standaloneAllowed: true } });
  const modInclusion = await prisma.module.create({ data: { name: 'Iekļaujošā izglītība praksē', hours: 8, standaloneAllowed: true } });
  const modSel = await prisma.module.create({ data: { name: 'Sociāli emocionālā audzināšana', hours: 8, standaloneAllowed: true } });
  const modManagement = await prisma.module.create({ data: { name: 'Vadības komandas darbs', hours: 12, standaloneAllowed: true } });
  const modProject = await prisma.module.create({ data: { name: 'Projektu vadība skolā', hours: 8, standaloneAllowed: true } });
  const modMinimumMirror = await prisma.module.create({ data: { name: 'STEM pilns modulis', hours: 24, standaloneAllowed: false } });

  console.log('Veidojam kursus...');
  async function createCourse({ name, type, totalHours, description, providerId, status, totalCapacity, requiresApproval, certificateText, targetGroupNames = [], subjectNames = [], stageNames = [], instructorIds = [], moduleIds = [] }) {
    const course = await prisma.course.create({
      data: {
        name, type, totalHours, description, providerId, status, totalCapacity, requiresApproval,
        certificateText,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
      },
    });
    for (const tg of targetGroupNames) await prisma.courseTargetGroup.create({ data: { courseId: course.id, targetGroupId: targetGroups[tg].id } });
    for (const s of subjectNames) await prisma.courseSubject.create({ data: { courseId: course.id, subjectId: subjects[s].id } });
    for (const st of stageNames) await prisma.courseEducationStage.create({ data: { courseId: course.id, educationStageId: stages[st].id } });
    for (const uid of instructorIds) await prisma.courseInstructor.create({ data: { courseId: course.id, userId: uid } });
    for (const mid of moduleIds) await prisma.courseModule.create({ data: { courseId: course.id, moduleId: mid } });
    return course;
  }

  const courseStemFull = await createCourse({
    name: 'STEM mācīšana pamatskolā (48h)', type: 'FULL_COURSE', totalHours: 48,
    description: 'Pilns kurss par STEM pieejas ieviešanu mācību procesā.',
    providerId: providers.metod.id, status: 'PUBLISHED', totalCapacity: 20, requiresApproval: false,
    certificateText: 'Apliecība par 48h profesionālās pilnveides kursu "STEM mācīšana pamatskolā"',
    targetGroupNames: ['Pamatskola', 'Sākumskola'], subjectNames: ['STEM / IT'], stageNames: ['Sākumskola', 'Pamatskola'],
    instructorIds: [vad1.id], moduleIds: [modDigitStandalone.id, modDigitAdvanced.id, modAssess.id],
  });

  const courseStemMinimum = await createCourse({
    name: 'STEM mācīšana pamatskolā — obligātais minimums (24h)', type: 'MINIMUM', totalHours: 24,
    description: 'Obligātā minimuma daļa no pilnā STEM kursa — pēc apguves var papildināt līdz pilnajam kursam.',
    providerId: providers.metod.id, status: 'PUBLISHED', totalCapacity: 25, requiresApproval: false,
    certificateText: 'Apliecība par 24h obligāto minimumu "STEM mācīšana pamatskolā"',
    targetGroupNames: ['Pamatskola', 'Sākumskola'], subjectNames: ['STEM / IT'], stageNames: ['Sākumskola', 'Pamatskola'],
    instructorIds: [vad1.id], moduleIds: [modDigitStandalone.id, modAssess.id],
  });

  const courseDigitalStandalone = await createCourse({
    name: 'Digitālo rīku ievads (atsevišķs kurss, 6h)', type: 'STANDALONE', totalHours: 6,
    description: 'Ātrs ievadkurss digitālo rīku lietošanai klasē.',
    providerId: providers.izm.id, status: 'PUBLISHED', totalCapacity: 30, requiresApproval: false,
    targetGroupNames: ['Jauktas grupas'], subjectNames: ['STEM / IT'], stageNames: [],
    instructorIds: [vad1.id], moduleIds: [modDigitStandalone.id],
  });

  const courseInclusionModular = await createCourse({
    name: 'Iekļaujošā izglītība un SEA (modulārs kurss, 16h)', type: 'MODULAR', totalHours: 16,
    description: 'Divi kombinējami moduļi — var apgūt kopā vai atsevišķi.',
    providerId: providers.privatais.id, status: 'PUBLISHED', totalCapacity: 24, requiresApproval: true,
    certificateText: 'Apliecība par apgūtajiem moduļiem iekļaujošās izglītības jomā',
    targetGroupNames: ['Atbalsta personāls', 'Pirmsskola', 'Pamatskola'], subjectNames: ['Iekļaujošā izglītība', 'Sociāli emocionālā audzināšana'], stageNames: ['Pirmsskola', 'Pamatskola'],
    instructorIds: [vad3.id], moduleIds: [modInclusion.id, modSel.id],
  });

  const courseManagement = await createCourse({
    name: 'Vadības komandu attīstības programma (12h)', type: 'STANDALONE', totalHours: 12,
    description: 'Programma skolu vadības komandām.',
    providerId: providers.viaa.id, status: 'PUBLISHED', totalCapacity: 15, requiresApproval: true,
    targetGroupNames: ['Vadības komandas'], subjectNames: ['Vadības kompetences'], stageNames: [],
    instructorIds: [vad2.id], moduleIds: [modManagement.id],
  });

  const courseProjectDraft = await createCourse({
    name: 'Projektu vadība izglītības iestādē (8h)', type: 'STANDALONE', totalHours: 8,
    description: 'Melnraksts — gaida publicēšanu.',
    providerId: providers.izm.id, status: 'DRAFT', totalCapacity: 20, requiresApproval: false,
    targetGroupNames: ['Vadības komandas', 'Jauktas grupas'], subjectNames: ['Vadības kompetences'], stageNames: [],
    instructorIds: [vad2.id], moduleIds: [modProject.id],
  });

  console.log('Veidojam norises (t.sk. apzinātu pārklāšanos)...');
  const now = dayjs();
  async function createSession({ courseId, moduleId, startAt, endAt, format, location, instructorId, capacity, status = 'PLANNED', targetGroupNames = [] }) {
    const session = await prisma.session.create({
      data: { courseId, moduleId, startAt: startAt.toDate(), endAt: endAt.toDate(), format, location, instructorId, capacity, status },
    });
    for (const tg of targetGroupNames) {
      await prisma.sessionTargetGroup.create({ data: { sessionId: session.id, targetGroupId: targetGroups[tg].id } });
    }
    return session;
  }

  const sess1 = await createSession({
    courseId: courseStemFull.id, startAt: now.add(10, 'day').hour(9).minute(0), endAt: now.add(10, 'day').hour(16).minute(0),
    format: 'IN_PERSON', location: 'Ventspils Metodiskais centrs, 101. telpa', instructorId: vad1.id, capacity: 20,
    targetGroupNames: ['Pamatskola', 'Sākumskola'],
  });

  // Apzināta pārklāšanās: šī norise pārklājas laikā ar sess1 UN dalās kopīgā mērķgrupā "Pamatskola".
  const sess2Conflict = await createSession({
    courseId: courseInclusionModular.id, startAt: now.add(10, 'day').hour(13).minute(0), endAt: now.add(10, 'day').hour(17).minute(0),
    format: 'REMOTE', location: 'Online (MS Teams)', instructorId: vad3.id, capacity: 24,
    targetGroupNames: ['Atbalsta personāls', 'Pamatskola'],
  });

  const sess3 = await createSession({
    courseId: courseStemMinimum.id, startAt: now.add(24, 'day').hour(9).minute(0), endAt: now.add(24, 'day').hour(16).minute(0),
    format: 'IN_PERSON', location: 'Ventspils Metodiskais centrs, 101. telpa', instructorId: vad1.id, capacity: 25,
    targetGroupNames: ['Pamatskola', 'Sākumskola'],
  });

  const sess4 = await createSession({
    courseId: courseDigitalStandalone.id, startAt: now.add(5, 'day').hour(14).minute(0), endAt: now.add(5, 'day').hour(18).minute(0),
    format: 'HYBRID', location: 'Ventspils IZM, 3. telpa', instructorId: vad1.id, capacity: 30,
    targetGroupNames: ['Jauktas grupas'],
  });

  const sess5 = await createSession({
    courseId: courseManagement.id, startAt: now.add(18, 'day').hour(10).minute(0), endAt: now.add(18, 'day').hour(16).minute(0),
    format: 'IN_PERSON', location: 'Ventspils pilsētas dome, sēžu zāle', instructorId: vad2.id, capacity: 2,
    targetGroupNames: ['Vadības komandas'],
  });

  // Otrs apzinātas pārklāšanās gadījums — nākamajā mēnesī, dalās mērķgrupā "Vidusskola".
  const sess6 = await createSession({
    courseId: courseManagement.id, startAt: now.add(45, 'day').hour(9).minute(0), endAt: now.add(45, 'day').hour(15).minute(0),
    format: 'IN_PERSON', location: 'Ventspils pilsētas dome, sēžu zāle', instructorId: vad2.id, capacity: 15,
    targetGroupNames: ['Vadības komandas', 'Vidusskola'],
  });
  const sess7Conflict = await createSession({
    courseId: courseInclusionModular.id, startAt: now.add(45, 'day').hour(11).minute(0), endAt: now.add(45, 'day').hour(14).minute(0),
    format: 'REMOTE', location: 'Online (Zoom)', instructorId: vad3.id, capacity: 24,
    targetGroupNames: ['Vidusskola', 'Atbalsta personāls'],
  });

  const sessPast1 = await createSession({
    courseId: courseStemFull.id, startAt: now.subtract(50, 'day').hour(9).minute(0), endAt: now.subtract(50, 'day').hour(16).minute(0),
    format: 'IN_PERSON', location: 'Ventspils Metodiskais centrs, 101. telpa', instructorId: vad1.id, capacity: 20, status: 'FINISHED',
    targetGroupNames: ['Pamatskola', 'Sākumskola'],
  });
  const sessPast2 = await createSession({
    courseId: courseDigitalStandalone.id, startAt: now.subtract(30, 'day').hour(14).minute(0), endAt: now.subtract(30, 'day').hour(18).minute(0),
    format: 'HYBRID', location: 'Ventspils IZM, 3. telpa', instructorId: vad1.id, capacity: 30, status: 'FINISHED',
    targetGroupNames: ['Jauktas grupas'],
  });

  console.log('Veidojam pieteikumus...');
  async function register(userId, sessionId, courseId, moduleId, status, attended = null) {
    await prisma.registration.create({
      data: { userId, sessionId, courseId, moduleId, status, attended, approverId: status === 'APPROVED' || status === 'REJECTED' ? admin1.id : null },
    });
  }

  // sess1 (kapacitāte 20) — vairāki apstiprināti pieteikumi
  for (const t of teachers.slice(0, 6)) {
    await register(t.id, sess1.id, courseStemFull.id, modDigitStandalone.id, 'APPROVED');
  }
  await register(teachers[6].id, sess1.id, courseStemFull.id, modDigitStandalone.id, 'SUBMITTED');

  // sess5 — kapacitāte tikai 2, lai parādītu WAITLISTED
  await register(teachers[5].id, sess5.id, courseManagement.id, modManagement.id, 'APPROVED');
  await register(teachers[7].id, sess5.id, courseManagement.id, modManagement.id, 'APPROVED');
  await register(teachers[8].id, sess5.id, courseManagement.id, modManagement.id, 'WAITLISTED');

  // sess4 — jaukts statusu klāsts
  await register(teachers[2].id, sess4.id, courseDigitalStandalone.id, modDigitStandalone.id, 'APPROVED');
  await register(teachers[3].id, sess4.id, courseDigitalStandalone.id, modDigitStandalone.id, 'REJECTED');
  await register(teachers[9].id, sess4.id, courseDigitalStandalone.id, modDigitStandalone.id, 'CANCELLED');

  // sess2Conflict (Iekļaujošā izglītība) — apstiprinājumu prasa kurss
  await register(teachers[6].id, sess2Conflict.id, courseInclusionModular.id, modInclusion.id, 'SUBMITTED');
  await register(teachers[7].id, sess2Conflict.id, courseInclusionModular.id, modSel.id, 'APPROVED');

  // sess3 (nākamā STEM minimuma norise)
  await register(teachers[0].id, sess3.id, courseStemMinimum.id, modDigitStandalone.id, 'APPROVED');
  await register(teachers[1].id, sess3.id, courseStemMinimum.id, modDigitStandalone.id, 'SUBMITTED');

  // Pabeigtās (pagātnes) norises — ar apmeklējuma faktu stundu uzskaitei
  for (const t of teachers.slice(0, 6)) {
    await register(t.id, sessPast1.id, courseStemFull.id, modDigitStandalone.id, 'APPROVED', 'YES');
  }
  await register(teachers[2].id, sessPast2.id, courseDigitalStandalone.id, modDigitStandalone.id, 'APPROVED', 'YES');
  await register(teachers[3].id, sessPast2.id, courseDigitalStandalone.id, modDigitStandalone.id, 'APPROVED', 'PARTIAL');
  await register(teachers[4].id, sessPast2.id, courseDigitalStandalone.id, modDigitStandalone.id, 'APPROVED', 'NO');

  console.log('Seed dati izveidoti!');
  console.log('Pieteikšanās (visiem lietotājiem parole ir "Parole123"):');
  console.log('  Administrators:      admin@ventspils.lv');
  console.log('  Kursu vadītājs:      sandra.ozola@metodcentrs.lv');
  console.log('  Pedagogs:            baiba.vitola@izglitiba.ventspils.lv');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
