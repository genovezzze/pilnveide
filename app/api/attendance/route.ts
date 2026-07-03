import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { AttendanceRecord } from "@/types";

export const dynamic = "force-dynamic";

const saveSchema = z.object({
  sessionId: z.string().uuid(),
  userId: z.string().uuid(),
  attended: z.boolean(),
  notes: z.string().trim().max(500).optional(),
});

async function loadAttendance(): Promise<AttendanceRecord[]> {
  const sql = getDb();
  const rows = await sql`
    select
      attendance.id::text,
      attendance.session_id::text,
      session.course_id::text,
      attendance.user_id::text,
      attendance.attended,
      attendance.hours_counted::float8,
      attendance.notes
    from attendance
    join course_sessions session on session.id = attendance.session_id
    order by session.start_datetime desc
  `;
  return rows.map((row) => ({
    id: String(row.id),
    sessionId: String(row.session_id),
    courseId: String(row.course_id),
    userId: String(row.user_id),
    attended: Boolean(row.attended),
    hoursCounted: Number(row.hours_counted),
    notes: row.notes ? String(row.notes) : undefined,
  }));
}

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  try {
    return NextResponse.json({ attendance: await loadAttendance() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās ielādēt apmeklējumu" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  const parsed = saveSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Apmeklējuma dati nav derīgi" }, { status: 400 });
  }

  try {
    const sql = getDb();
    const { sessionId, userId, attended, notes } = parsed.data;
    const [session] = await sql`
      select
        session.id,
        session.course_id,
        session.status,
        greatest(0, extract(epoch from (session.end_datetime - session.start_datetime)) / 3600)::float8 as hours,
        course.total_hours::float8,
        course.minimum_hours::float8
      from course_sessions session
      join courses course on course.id = session.course_id
      where session.id = ${sessionId}::uuid
    `;
    if (!session) {
      return NextResponse.json({ message: "Nodarbība nav atrasta" }, { status: 404 });
    }
    if (String(session.status) === "cancelled") {
      return NextResponse.json({ message: "Atceltai nodarbībai apmeklējumu atzīmēt nevar" }, { status: 409 });
    }

    const [registration] = await sql`
      select id, status
      from registrations
      where course_id = ${session.course_id}
        and user_id = ${userId}::uuid
        and module_id is null
        and session_id is null
        and status in ('approved', 'completed')
    `;
    if (!registration) {
      return NextResponse.json({ message: "Pedagogam nav apstiprinātas dalības šajā kursā" }, { status: 409 });
    }

    const countedHours = attended ? Number(session.hours) : 0;
    await sql`
      insert into attendance (session_id, user_id, attended, hours_counted, notes)
      values (${sessionId}::uuid, ${userId}::uuid, ${attended}, ${countedHours}, ${notes ?? null})
      on conflict (session_id, user_id) do update set
        attended = excluded.attended,
        hours_counted = excluded.hours_counted,
        notes = excluded.notes
    `;

    const [summary] = await sql`
      select coalesce(sum(attendance.hours_counted), 0)::float8 as hours
      from attendance
      join course_sessions session on session.id = attendance.session_id
      where attendance.user_id = ${userId}::uuid
        and session.course_id = ${session.course_id}
    `;
    const completedHours = Number(summary?.hours ?? 0);
    const requiredHours = Number(session.minimum_hours) > 0
      ? Number(session.minimum_hours)
      : Number(session.total_hours);

    if (completedHours >= requiredHours) {
      await sql`
        update registrations
        set status = 'completed'
        where id = ${registration.id}
      `;
      await sql`
        insert into certificates (user_id, course_id, hours, completed_at)
        values (${userId}::uuid, ${session.course_id}, ${completedHours}, now())
        on conflict (course_id, user_id) where module_id is null
        do update set hours = excluded.hours, completed_at = excluded.completed_at
      `;
      if (String(registration.status) !== "completed") {
        await sql`
          insert into notifications (user_id, title, message, href)
          select
            ${userId}::uuid,
            'Kurss pabeigts',
            ${`Ir izpildīts nepieciešamais ${requiredHours} stundu apjoms. Apliecinājums ir pieejams profilā.`},
            '/profile'
        `;
      }
    } else {
      await sql`
        update registrations
        set status = 'approved'
        where id = ${registration.id} and status = 'completed'
      `;
      await sql`
        delete from certificates
        where user_id = ${userId}::uuid
          and course_id = ${session.course_id}
          and module_id is null
      `;
    }

    return NextResponse.json({
      attendance: await loadAttendance(),
      completedHours,
      requiredHours,
      courseCompleted: completedHours >= requiredHours,
    });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās saglabāt apmeklējumu" },
      { status: 500 },
    );
  }
}
