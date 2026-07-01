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

const formats = {
  "Klātienē": "klatiene",
  "Tiešsaistē": "tiesaiste",
  Hibrīds: "hibrids",
} as const;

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
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const [course] = uuidPattern.test(data.courseId)
      ? await sql`select id, capacity from courses where id = ${data.courseId}::uuid limit 1`
      : await sql`select id, capacity from courses where title = ${data.courseTitle} order by created_at limit 1`;
    if (!course) return NextResponse.json({ message: "Kurss Neon datubāzē nav atrasts" }, { status: 404 });

    let [instructor] = await sql`
      select id from instructors where full_name = ${data.instructor} order by id limit 1
    `;
    if (!instructor) {
      [instructor] = await sql`
        insert into instructors (full_name) values (${data.instructor}) returning id
      `;
    }

    const overlaps = await sql`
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
