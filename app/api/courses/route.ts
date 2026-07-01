import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { Course, CourseStatus, CourseType } from "@/types";

export const dynamic = "force-dynamic";

const courseSchema = z.object({
  title: z.string().min(4),
  description: z.string().min(20),
  type: z.enum(["Pilnais kurss", "Obligātais minimums", "Modulis", "Atsevišķs kurss"]),
  totalHours: z.number().positive(),
  minimumHours: z.number().min(0),
  provider: z.string().min(1),
  instructor: z.string().min(2),
  status: z.enum(["Melnraksts", "Plānots", "Publicēts", "Pabeigts", "Atcelts"]),
  approvalRequired: z.boolean(),
  capacity: z.number().int().positive(),
  targetAudiences: z.array(z.string()),
  educationStages: z.array(z.string()),
  subjects: z.array(z.string()),
  modules: z.array(z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    hours: z.number().positive(),
    order: z.number().int(),
    canBeCombined: z.boolean(),
    relatedCourseId: z.string().optional(),
  })),
  sessions: z.array(z.unknown()).default([]),
  color: z.string().default("#2d72a8"),
});

const courseTypes: Record<CourseType, string> = {
  "Pilnais kurss": "pilnais_kurss",
  "Obligātais minimums": "obligatais_minimums",
  Modulis: "modulis",
  "Atsevišķs kurss": "atsevisks_kurss",
};
const courseTypesFromDb: Record<string, CourseType> = Object.fromEntries(
  Object.entries(courseTypes).map(([label, value]) => [value, label]),
) as Record<string, CourseType>;

const statuses: Record<CourseStatus, string> = {
  Melnraksts: "draft",
  Plānots: "planned",
  Publicēts: "published",
  Pabeigts: "completed",
  Atcelts: "cancelled",
};
const statusesFromDb: Record<string, CourseStatus> = Object.fromEntries(
  Object.entries(statuses).map(([label, value]) => [value, label]),
) as Record<string, CourseStatus>;

export async function GET() {
  if (!isDatabaseConfigured) return NextResponse.json({ courses: [], mode: "demo" });

  try {
    const sql = getDb();
    const rows = await sql`
      select
        c.id::text,
        c.title,
        c.description,
        c.course_type,
        c.total_hours::float8,
        c.minimum_hours::float8,
        coalesce(p.name, '') as provider,
        coalesce(i.full_name, '') as instructor,
        c.status,
        c.approval_required,
        c.capacity,
        (
          select count(*)::int from registrations r
          where r.course_id = c.id and r.status not in ('rejected', 'cancelled')
        ) as registered,
        (
          select count(*)::int from registrations r
          where r.course_id = c.id and r.status in ('approved', 'completed')
        ) as approved,
        coalesce((
          select json_agg(ta.name order by ta.name)
          from course_target_audiences cta
          join target_audiences ta on ta.id = cta.target_audience_id
          where cta.course_id = c.id
        ), '[]'::json) as target_audiences,
        coalesce((
          select json_agg(es.name order by es.name)
          from course_education_stages ces
          join education_stages es on es.id = ces.education_stage_id
          where ces.course_id = c.id
        ), '[]'::json) as education_stages,
        coalesce((
          select json_agg(s.name order by s.name)
          from course_subjects cs
          join subjects s on s.id = cs.subject_id
          where cs.course_id = c.id
        ), '[]'::json) as subjects,
        coalesce((
          select json_agg(json_build_object(
            'id', cm.id::text,
            'title', cm.title,
            'description', cm.description,
            'hours', cm.hours::float8,
            'order', cm.module_order,
            'canBeCombined', cm.can_be_combined
          ) order by cm.module_order)
          from course_modules cm where cm.course_id = c.id
        ), '[]'::json) as modules,
        coalesce((
          select json_agg(json_build_object(
            'id', session.id::text,
            'title', session.title,
            'start', session.start_datetime,
            'end', session.end_datetime,
            'location', coalesce(session.location, ''),
            'format', session.format,
            'capacity', session.capacity,
            'instructor', coalesce(session_instructor.full_name, i.full_name, ''),
            'status', session.status
          ) order by session.start_datetime)
          from course_sessions session
          left join instructors session_instructor on session_instructor.id = session.instructor_id
          where session.course_id = c.id
        ), '[]'::json) as sessions
      from courses c
      left join providers p on p.id = c.provider_id
      left join instructors i on i.id = c.instructor_id
      order by c.created_at desc
    `;

    const colors = ["#2d72a8", "#65885b", "#8b65a5", "#b67835", "#bc5967", "#357f78"];
    const courses: Course[] = rows.map((row, index) => {
      const targetAudiences = row.target_audiences as string[];
      const id = String(row.id);
      const sessionStatuses: Record<string, Course["sessions"][number]["status"]> = {
        planned: "Plānots",
        published: "Apstiprināts",
        completed: "Pabeigts",
        cancelled: "Atcelts",
      };
      const sessionFormats: Record<string, Course["sessions"][number]["format"]> = {
        klatiene: "Klātienē",
        tiesaiste: "Tiešsaistē",
        hibrids: "Hibrīds",
      };
      const rawSessions = row.sessions as Array<Record<string, unknown>>;
      return {
        id,
        title: String(row.title),
        description: String(row.description),
        type: courseTypesFromDb[String(row.course_type)],
        totalHours: Number(row.total_hours),
        minimumHours: Number(row.minimum_hours),
        provider: String(row.provider),
        instructor: String(row.instructor),
        status: statusesFromDb[String(row.status)],
        approvalRequired: Boolean(row.approval_required),
        capacity: Number(row.capacity),
        registered: Number(row.registered),
        approved: Number(row.approved),
        targetAudiences,
        educationStages: row.education_stages as string[],
        subjects: row.subjects as string[],
        modules: row.modules as Course["modules"],
        sessions: rawSessions.map((session) => ({
          id: String(session.id),
          courseId: id,
          title: String(session.title),
          start: String(session.start),
          end: String(session.end),
          location: String(session.location),
          format: sessionFormats[String(session.format)],
          capacity: Number(session.capacity),
          instructor: String(session.instructor),
          targetAudiences,
          status: sessionStatuses[String(session.status)] ?? "Plānots",
        })),
        color: colors[index % colors.length],
      };
    });
    return NextResponse.json({ courses, mode: "database" });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās ielādēt kursus" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }

  const parsed = courseSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Kursa dati nav derīgi", issues: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const course = parsed.data;
    const sql = getDb();
    const [provider] = await sql`
      insert into providers (name, provider_type)
      values (${course.provider}, 'external')
      on conflict (name) do update set name = excluded.name
      returning id
    `;
    let [instructor] = await sql`
      select id from instructors
      where full_name = ${course.instructor} and provider_id = ${provider.id}
      limit 1
    `;
    if (!instructor) {
      [instructor] = await sql`
        insert into instructors (full_name, provider_id)
        values (${course.instructor}, ${provider.id})
        returning id
      `;
    }
    const [created] = await sql`
      insert into courses (
        title, description, course_type, total_hours, minimum_hours,
        provider_id, instructor_id, status, approval_required, capacity
      )
      values (
        ${course.title}, ${course.description}, ${courseTypes[course.type]}::course_type,
        ${course.totalHours}, ${course.minimumHours}, ${provider.id}, ${instructor.id},
        ${statuses[course.status]}::course_status, ${course.approvalRequired}, ${course.capacity}
      )
      returning id::text
    `;
    const courseId = String(created.id);
    const relatedQueries = [
      ...course.targetAudiences.map((name) => sql`
        insert into course_target_audiences (course_id, target_audience_id)
        select ${courseId}::uuid, id from target_audiences where name = ${name}
        on conflict do nothing
      `),
      ...course.educationStages.map((name) => sql`
        insert into course_education_stages (course_id, education_stage_id)
        select ${courseId}::uuid, id from education_stages where name = ${name}
        on conflict do nothing
      `),
      ...course.subjects.map((name) => sql`
        insert into course_subjects (course_id, subject_id)
        select ${courseId}::uuid, id from subjects where name = ${name}
        on conflict do nothing
      `),
      ...course.modules.map((module) => sql`
        insert into course_modules (
          course_id, title, description, hours, module_order, can_be_combined, status
        )
        values (
          ${courseId}::uuid, ${module.title}, ${module.description}, ${module.hours},
          ${module.order}, ${module.canBeCombined}, ${statuses[course.status]}::course_status
        )
      `),
    ];
    if (relatedQueries.length) await sql.transaction(relatedQueries);

    return NextResponse.json({
      course: { ...course, id: courseId, registered: 0, approved: 0 },
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās saglabāt kursu" },
      { status: 500 },
    );
  }
}
