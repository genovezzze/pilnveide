import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

const schema = z.object({
  courseId: z.string().min(1),
  courseTitle: z.string().min(1),
  title: z.string().min(3),
  start: z.string().datetime({ offset: true }),
  end: z.string().datetime({ offset: true }),
  location: z.string().min(2),
  format: z.enum(["Klātienē", "Tiešsaistē", "Hibrīds"]),
  capacity: z.number().int().positive(),
  instructor: z.string().min(2),
  targetAudiences: z.array(z.string()),
});
const updateSchema = schema.extend({
  id: z.string().uuid(),
  status: z.enum(["Plānots", "Apstiprināts", "Pabeigts", "Atcelts"]),
});

const formats = {
  "Klātienē": "klatiene",
  "Tiešsaistē": "tiesaiste",
  Hibrīds: "hibrids",
} as const;
const statuses = {
  Plānots: "planned",
  Apstiprināts: "published",
  Pabeigts: "completed",
  Atcelts: "cancelled",
} as const;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function findRegisteredInstructor(fullName: string) {
  const sql = getDb();
  const [instructor] = await sql`
    select instructor.id
    from instructors instructor
    join user_profiles profile on profile.id = instructor.user_profile_id
    join user_profile_professional_roles profile_role on profile_role.user_id = profile.id
    join professional_roles professional_role on professional_role.id = profile_role.professional_role_id
    where instructor.full_name = ${fullName}
      and profile.is_active = true
      and professional_role.name = 'Kursu vadītājs'
    order by instructor.id
    limit 1
  `;
  return instructor;
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Norises dati nav derīgi", issues: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;
  if (new Date(data.end) <= new Date(data.start)) {
    return NextResponse.json({ message: "Beigu laikam jābūt vēlākam par sākuma laiku" }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [course] = uuidPattern.test(data.courseId)
      ? await sql`select id, capacity from courses where id = ${data.courseId}::uuid limit 1`
      : await sql`select id, capacity from courses where title = ${data.courseTitle} order by created_at limit 1`;
    if (!course) return NextResponse.json({ message: "Kurss Neon datubāzē nav atrasts" }, { status: 404 });

    const instructor = await findRegisteredInstructor(data.instructor);
    if (!instructor) {
      return NextResponse.json(
        { message: "Kursam nav piesaistīts aktīvs, reģistrēts kursu vadītājs" },
        { status: 409 },
      );
    }

    const [configuration] = await sql`select conflict_detection from platform_settings where id = 'main'`;
    const overlaps = configuration?.conflict_detection === false ? [] : await sql`
      select
        existing.id::text,
        existing.title,
        coalesce(existing.location, '') as location,
        coalesce(existing_instructor.full_name, '') as instructor
      from course_sessions existing
      left join instructors existing_instructor on existing_instructor.id = existing.instructor_id
      where ${data.start}::timestamptz < existing.end_datetime
        and ${data.end}::timestamptz > existing.start_datetime
        and existing.status not in ('cancelled', 'completed')
        and (
          existing.instructor_id = ${instructor.id}
          or lower(coalesce(existing.location, '')) = lower(${data.location})
        )
    `;
    if (overlaps.length) {
      return NextResponse.json({
        message: `Norise pārklājas ar “${overlaps[0].title}” (${overlaps[0].location || overlaps[0].instructor})`,
      }, { status: 409 });
    }

    const [created] = await sql`
      insert into course_sessions (
        course_id, title, start_datetime, end_datetime, location,
        format, capacity, instructor_id, status
      )
      values (
        ${course.id}, ${data.title}, ${data.start}::timestamptz, ${data.end}::timestamptz,
        ${data.location}, ${formats[data.format]}::session_format,
        ${data.capacity || course.capacity}, ${instructor.id}, 'planned'
      )
      returning id::text
    `;

    return NextResponse.json({
      session: {
        id: String(created.id),
        courseId: data.courseId,
        title: data.title,
        start: data.start,
        end: data.end,
        location: data.location,
        format: data.format,
        capacity: data.capacity,
        instructor: data.instructor,
        targetAudiences: data.targetAudiences,
        status: "Plānots",
      },
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās saglabāt norisi" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Norises dati nav derīgi", issues: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;
  if (new Date(data.end) <= new Date(data.start)) {
    return NextResponse.json({ message: "Beigu laikam jābūt vēlākam par sākuma laiku" }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [existingSession] = await sql`select id from course_sessions where id = ${data.id}::uuid`;
    if (!existingSession) return NextResponse.json({ message: "Norise nav atrasta" }, { status: 404 });
    const [course] = uuidPattern.test(data.courseId)
      ? await sql`select id, capacity from courses where id = ${data.courseId}::uuid limit 1`
      : await sql`select id, capacity from courses where title = ${data.courseTitle} order by created_at limit 1`;
    if (!course) return NextResponse.json({ message: "Kurss Neon datubāzē nav atrasts" }, { status: 404 });

    const instructor = await findRegisteredInstructor(data.instructor);
    if (!instructor) {
      return NextResponse.json(
        { message: "Kursam nav piesaistīts aktīvs, reģistrēts kursu vadītājs" },
        { status: 409 },
      );
    }
    const [configuration] = await sql`select conflict_detection from platform_settings where id = 'main'`;
    const overlaps = configuration?.conflict_detection === false ? [] : await sql`
      select existing.id::text, existing.title, coalesce(existing.location, '') as location
      from course_sessions existing
      where existing.id <> ${data.id}::uuid
        and ${data.start}::timestamptz < existing.end_datetime
        and ${data.end}::timestamptz > existing.start_datetime
        and existing.status not in ('cancelled', 'completed')
        and (
          existing.instructor_id = ${instructor.id}
          or (${data.format !== "Tiešsaistē"} and lower(coalesce(existing.location, '')) = lower(${data.location}))
        )
    `;
    if (overlaps.length) {
      return NextResponse.json(
        { message: `Norise pārklājas ar “${overlaps[0].title}” (${overlaps[0].location})` },
        { status: 409 },
      );
    }

    await sql`
      update course_sessions set
        course_id = ${course.id},
        title = ${data.title},
        start_datetime = ${data.start}::timestamptz,
        end_datetime = ${data.end}::timestamptz,
        location = ${data.location},
        format = ${formats[data.format]}::session_format,
        capacity = ${data.capacity || course.capacity},
        instructor_id = ${instructor.id},
        status = ${statuses[data.status]}::course_status
      where id = ${data.id}::uuid
    `;
    return NextResponse.json({ id: data.id });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās atjaunināt norisi" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !uuidPattern.test(id)) {
    return NextResponse.json({ message: "Nederīgs norises identifikators" }, { status: 400 });
  }
  try {
    const sql = getDb();
    const [session] = await sql`
      select id, (select count(*) from registrations where session_id = course_sessions.id)::int as registrations
      from course_sessions where id = ${id}::uuid
    `;
    if (!session) return NextResponse.json({ message: "Norise nav atrasta" }, { status: 404 });
    if (Number(session.registrations) > 0) {
      return NextResponse.json(
        { message: "Norisi ar pieteikumiem nevar dzēst. Mainiet tās statusu uz “Atcelts”." },
        { status: 409 },
      );
    }
    await sql`delete from course_sessions where id = ${id}::uuid`;
    return NextResponse.json({ id });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās dzēst norisi" },
      { status: 500 },
    );
  }
}
