import { pathToFileURL } from "node:url";
import { neon } from "@neondatabase/serverless";

const courses = [
  {
    title: "Digitālie rīki mācību procesā",
    description: "Praktiska programma digitālo rīku jēgpilnai izmantošanai stundās — no idejas līdz skolēnu iesaistei un novērtēšanai.",
    type: "pilnais_kurss",
    totalHours: 48,
    minimumHours: 24,
    provider: "Ventspils Digitālais centrs",
    instructor: "Sandra Ozola",
    status: "published",
    approvalRequired: true,
    capacity: 24,
    audiences: ["Sākumskola", "Pamatskola"],
    stages: ["Sākumskola", "Pamatskola"],
    subjects: ["Digitālās prasmes", "Datorika"],
    modules: [
      { title: "Digitālā mācību vide", description: "Rīku atlase un droša vide.", hours: 16, order: 1, canBeCombined: true },
      { title: "Interaktīva stunda", description: "Iesaistes metodes un praktiskie scenāriji.", hours: 16, order: 2, canBeCombined: true },
      { title: "Digitālā vērtēšana", description: "Atgriezeniskā saite un datu izmantošana.", hours: 16, order: 3, canBeCombined: false },
    ],
    sessions: [
      { title: "Digitālā mācību vide", start: "2026-07-08T09:00:00+03:00", end: "2026-07-08T13:00:00+03:00", location: "Digitālais centrs, 2. zāle", format: "klatiene" },
      { title: "Interaktīva stunda", start: "2026-07-15T09:00:00+03:00", end: "2026-07-15T13:00:00+03:00", location: "Tiešsaistē", format: "tiesaiste" },
    ],
  },
  {
    title: "Iekļaujošā izglītība klasē",
    description: "Konkrētas metodes daudzveidīgu skolēnu vajadzību atpazīšanai, mācību procesa pielāgošanai un sadarbībai ar atbalsta komandu.",
    type: "obligatais_minimums",
    totalHours: 24,
    minimumHours: 24,
    provider: "Latvijas Universitāte",
    instructor: "Agnese Ziediņa",
    status: "published",
    approvalRequired: false,
    capacity: 30,
    audiences: ["Pirmsskola", "Sākumskola", "Pamatskola"],
    stages: ["Pirmsskola", "Sākumskola", "Pamatskola"],
    subjects: ["Iekļaujošā izglītība"],
    modules: [
      { title: "Iekļaujošas klases pamati", description: "Vajadzību atpazīšana un rīcība.", hours: 12, order: 1, canBeCombined: true },
      { title: "Atbalsta komandas sadarbība", description: "Gadījumu analīze.", hours: 12, order: 2, canBeCombined: true },
    ],
    sessions: [
      { title: "Iekļaujošas klases pamati", start: "2026-07-08T10:00:00+03:00", end: "2026-07-08T14:00:00+03:00", location: "Ventspils Tehnoloģiju vidusskola, aktu zāle", format: "hibrids" },
    ],
  },
  {
    title: "AI rīki pedagoga ikdienā",
    description: "Īss un intensīvs modulis par mākslīgā intelekta izmantošanu stundu plānošanā, materiālu veidošanā un administratīvā darba atvieglošanā.",
    type: "modulis",
    totalHours: 8,
    minimumHours: 8,
    provider: "Ventspils Digitālais centrs",
    instructor: "Sandra Ozola",
    status: "published",
    approvalRequired: false,
    capacity: 20,
    audiences: ["Jauktas grupas"],
    stages: ["Sākumskola", "Pamatskola", "Vidusskola"],
    subjects: ["Digitālās prasmes"],
    modules: [],
    sessions: [
      { title: "AI rīki pedagoga ikdienā", start: "2026-07-22T13:00:00+03:00", end: "2026-07-22T17:00:00+03:00", location: "Digitālais centrs, 1. zāle", format: "klatiene" },
    ],
  },
  {
    title: "Vadības komandu līderības darbnīca",
    description: "Darbnīca skolu vadības komandām par pārmaiņu vadību, komandas uzticēšanos un profesionālām sarunām.",
    type: "atsevisks_kurss",
    totalHours: 12,
    minimumHours: 12,
    provider: "Metodiskais centrs “Izaugsme”",
    instructor: "Andris Siliņš",
    status: "planned",
    approvalRequired: true,
    capacity: 18,
    audiences: ["Vadības komandas"],
    stages: ["Vadība"],
    subjects: ["Vadība un līderība"],
    modules: [],
    sessions: [
      { title: "Līderības darbnīca", start: "2026-08-12T09:00:00+03:00", end: "2026-08-12T15:00:00+03:00", location: "Ventspils Izglītības pārvalde", format: "klatiene" },
    ],
  },
  {
    title: "Atbalsta personāla sadarbības modelis",
    description: "Starpdisciplināras sadarbības modelis skolas atbalsta komandai, ar praktiskiem algoritmiem un dokumentācijas paraugiem.",
    type: "atsevisks_kurss",
    totalHours: 16,
    minimumHours: 16,
    provider: "Ventspils Izglītības pārvalde",
    instructor: "Agnese Ziediņa",
    status: "published",
    approvalRequired: true,
    capacity: 24,
    audiences: ["Atbalsta personāls"],
    stages: ["Atbalsta personāls"],
    subjects: ["Atbalsta personāls", "Iekļaujošā izglītība"],
    modules: [],
    sessions: [
      { title: "Sadarbības modelis praksē", start: "2026-08-19T10:00:00+03:00", end: "2026-08-19T16:00:00+03:00", location: "Ventspils Krišjaņa Valdemāra pamatskola", format: "klatiene" },
    ],
  },
  {
    title: "Formatīvā vērtēšana matemātikā",
    description: "Praktiski paņēmieni skolēnu domāšanas izzināšanai un efektīvai atgriezeniskajai saitei matemātikas stundās.",
    type: "atsevisks_kurss",
    totalHours: 12,
    minimumHours: 12,
    provider: "Latvijas Universitāte",
    instructor: "Juris Vētra",
    status: "published",
    approvalRequired: false,
    capacity: 26,
    audiences: ["Sākumskola", "Pamatskola"],
    stages: ["Sākumskola", "Pamatskola"],
    subjects: ["Matemātika"],
    modules: [],
    sessions: [
      { title: "Formatīvā vērtēšana matemātikā", start: "2026-09-09T10:00:00+03:00", end: "2026-09-09T16:00:00+03:00", location: "Ventspils Centra sākumskola", format: "hibrids" },
    ],
  },
];

async function ensureNamedRecord(sql, table, name, extraColumns = {}) {
  const allowedTables = new Set(["providers", "instructors", "target_audiences", "education_stages", "subjects"]);
  if (!allowedTables.has(table)) throw new Error(`Neatļauta tabula: ${table}`);

  const nameColumn = table === "instructors" ? "full_name" : "name";
  const rows = await sql.query(`select id from ${table} where ${nameColumn} = $1 order by id limit 1`, [name]);
  if (rows[0]) return rows[0].id;

  if (table === "providers") {
    const [created] = await sql`insert into providers (name, provider_type) values (${name}, ${extraColumns.providerType ?? "external"}::provider_type) returning id`;
    return created.id;
  }
  if (table === "instructors") {
    const [created] = await sql`insert into instructors (full_name, provider_id) values (${name}, ${extraColumns.providerId}) returning id`;
    return created.id;
  }

  const [created] = await sql.query(`insert into ${table} (${nameColumn}) values ($1) returning id`, [name]);
  return created.id;
}

export async function migrateDemoData(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error("DATABASE_URL nav iestatīts");
  const sql = neon(connectionString);
  let createdCourses = 0;
  let createdSessions = 0;

  for (const course of courses) {
    const providerId = await ensureNamedRecord(sql, "providers", course.provider, {
      providerType: course.provider.startsWith("Ventspils") ? "internal" : "external",
    });
    const instructorId = await ensureNamedRecord(sql, "instructors", course.instructor, { providerId });

    let [storedCourse] = await sql`select id from courses where title = ${course.title} order by created_at limit 1`;
    if (storedCourse) {
      [storedCourse] = await sql`
        update courses set
          description = ${course.description},
          course_type = ${course.type}::course_type,
          total_hours = ${course.totalHours},
          minimum_hours = ${course.minimumHours},
          provider_id = ${providerId},
          instructor_id = ${instructorId},
          status = ${course.status}::course_status,
          approval_required = ${course.approvalRequired},
          capacity = ${course.capacity},
          updated_at = now()
        where id = ${storedCourse.id}
        returning id
      `;
    } else {
      [storedCourse] = await sql`
        insert into courses (
          title, description, course_type, total_hours, minimum_hours,
          provider_id, instructor_id, status, approval_required, capacity
        )
        values (
          ${course.title}, ${course.description}, ${course.type}::course_type,
          ${course.totalHours}, ${course.minimumHours}, ${providerId}, ${instructorId},
          ${course.status}::course_status, ${course.approvalRequired}, ${course.capacity}
        )
        returning id
      `;
      createdCourses += 1;
    }
    const courseId = storedCourse.id;

    for (const name of course.audiences) {
      const targetId = await ensureNamedRecord(sql, "target_audiences", name);
      await sql`insert into course_target_audiences (course_id, target_audience_id) values (${courseId}, ${targetId}) on conflict do nothing`;
    }
    for (const name of course.stages) {
      const stageId = await ensureNamedRecord(sql, "education_stages", name);
      await sql`insert into course_education_stages (course_id, education_stage_id) values (${courseId}, ${stageId}) on conflict do nothing`;
    }
    for (const name of course.subjects) {
      const subjectId = await ensureNamedRecord(sql, "subjects", name);
      await sql`insert into course_subjects (course_id, subject_id) values (${courseId}, ${subjectId}) on conflict do nothing`;
    }
    for (const module of course.modules) {
      const [storedModule] = await sql`select id from course_modules where course_id = ${courseId} and title = ${module.title} order by id limit 1`;
      if (storedModule) {
        await sql`
          update course_modules set
            description = ${module.description},
            hours = ${module.hours},
            module_order = ${module.order},
            can_be_combined = ${module.canBeCombined},
            status = ${course.status}::course_status
          where id = ${storedModule.id}
        `;
      } else {
        await sql`
          insert into course_modules (
            course_id, title, description, hours, module_order, can_be_combined, status
          )
          values (
            ${courseId}, ${module.title}, ${module.description}, ${module.hours},
            ${module.order}, ${module.canBeCombined}, ${course.status}::course_status
          )
        `;
      }
    }
    for (const session of course.sessions) {
      const [storedSession] = await sql`
        select id from course_sessions
        where course_id = ${courseId}
          and title = ${session.title}
          and start_datetime = ${session.start}::timestamptz
        limit 1
      `;
      if (storedSession) {
        await sql`
          update course_sessions set
            end_datetime = ${session.end}::timestamptz,
            location = ${session.location},
            format = ${session.format}::session_format,
            capacity = ${course.capacity},
            instructor_id = ${instructorId}
          where id = ${storedSession.id}
        `;
      } else {
        await sql`
          insert into course_sessions (
            course_id, title, start_datetime, end_datetime, location,
            format, capacity, instructor_id, status
          )
          values (
            ${courseId}, ${session.title}, ${session.start}::timestamptz,
            ${session.end}::timestamptz, ${session.location},
            ${session.format}::session_format, ${course.capacity}, ${instructorId}, 'planned'
          )
        `;
        createdSessions += 1;
      }
    }
  }

  const [totals] = await sql`
    select
      (select count(*) from courses)::int as courses,
      (select count(*) from course_sessions)::int as sessions,
      (select count(*) from course_modules)::int as modules
  `;
  return { createdCourses, createdSessions, totals };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await migrateDemoData();
  console.log(JSON.stringify(result, null, 2));
}
