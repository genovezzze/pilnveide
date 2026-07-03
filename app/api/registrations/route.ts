import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { Registration, RegistrationStatus } from "@/types";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  userId: z.string().uuid(),
  courseId: z.string().uuid(),
});

const updateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum([
    "Gaida apstiprinājumu",
    "Apstiprināts",
    "Gaidīšanas rindā",
    "Noraidīts",
    "Atcelts",
    "Pabeigts",
  ]),
});

const statusToDb: Record<RegistrationStatus, string> = {
  "Gaida apstiprinājumu": "pending",
  "Apstiprināts": "approved",
  "Gaidīšanas rindā": "waitlisted",
  "Noraidīts": "rejected",
  "Atcelts": "cancelled",
  "Pabeigts": "completed",
};

const statusFromDb: Record<string, RegistrationStatus> = Object.fromEntries(
  Object.entries(statusToDb).map(([label, value]) => [value, label]),
) as Record<string, RegistrationStatus>;

async function loadRegistrations() {
  const sql = getDb();
  const rows = await sql`
    select
      registration.id::text,
      registration.course_id::text,
      registration.user_id::text,
      registration.status,
      registration.registered_at,
      registration.notes,
      attendance.attended,
      attendance.hours_counted::float8
    from registrations registration
    left join lateral (
      select bool_or(item.attended) as attended, sum(item.hours_counted)::float8 as hours_counted
      from attendance item
      join course_sessions session on session.id = item.session_id
      where item.user_id = registration.user_id
        and session.course_id = registration.course_id
    ) attendance on true
    where registration.module_id is null and registration.session_id is null
    order by registration.registered_at desc
  `;

  return rows.map((row): Registration => ({
    id: String(row.id),
    courseId: String(row.course_id),
    userId: String(row.user_id),
    status: statusFromDb[String(row.status)],
    registeredAt: new Date(String(row.registered_at)).toISOString(),
    note: row.notes ? String(row.notes) : undefined,
    attended: row.attended === null ? undefined : Boolean(row.attended),
    hoursCounted: row.hours_counted === null ? undefined : Number(row.hours_counted),
  }));
}

async function promoteWaitlisted(courseId: string) {
  const sql = getDb();
  const [course] = await sql`
    select title, capacity, approval_required,
      (
        select count(*)
        from registrations
        where course_id = courses.id
          and module_id is null
          and session_id is null
          and status in ('approved', 'completed')
      )::int as approved
    from courses
    where id = ${courseId}::uuid
  `;
  if (!course || Number(course.approved) >= Number(course.capacity)) return;

  const [next] = await sql`
    select id, user_id
    from registrations
    where course_id = ${courseId}::uuid
      and status = 'waitlisted'
      and module_id is null
      and session_id is null
    order by registered_at
    limit 1
  `;
  if (!next) return;

  const nextStatus = course.approval_required ? "pending" : "approved";
  await sql`
    update registrations
    set
      status = ${nextStatus}::registration_status,
      approved_at = case when ${nextStatus} = 'approved' then now() else null end
    where id = ${next.id}
  `;
  await sql`
    insert into notifications (user_id, title, message, href)
    values (
      ${next.user_id},
      ${nextStatus === "approved" ? "Dalība apstiprināta" : "Atbrīvojusies vieta kursā"},
      ${nextStatus === "approved"
        ? `Jūsu dalība kursā “${String(course.title)}” ir apstiprināta.`
        : `Kursā “${String(course.title)}” ir atbrīvojusies vieta; pieteikums gaida administratora lēmumu.`},
      ${`/courses/${courseId}`}
    )
  `;
}

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  try {
    return NextResponse.json({ registrations: await loadRegistrations() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās ielādēt pieteikumus" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Pieteikuma dati nav derīgi" }, { status: 400 });
  }
  const { userId, courseId } = parsed.data;

  try {
    const sql = getDb();
    const [course] = await sql`
      select id, title, capacity, approval_required, status,
        (
          select count(*)
          from registrations
          where course_id = courses.id
            and module_id is null
            and session_id is null
            and status in ('approved', 'completed')
        )::int as approved
      from courses
      where id = ${courseId}::uuid
    `;
    if (!course) {
      return NextResponse.json({ message: "Kurss nav atrasts" }, { status: 404 });
    }
    if (["cancelled", "completed"].includes(String(course.status))) {
      return NextResponse.json({ message: "Šim kursam pieteikšanās ir slēgta" }, { status: 409 });
    }

    const [user] = await sql`
      select id
      from user_profiles
      where id = ${userId}::uuid and is_active = true and role = 'pedagogs'
    `;
    if (!user) {
      return NextResponse.json({ message: "Aktīvs pedagogs nav atrasts" }, { status: 404 });
    }

    const [previous] = await sql`
      select id, status
      from registrations
      where course_id = ${courseId}::uuid
        and user_id = ${userId}::uuid
        and module_id is null
        and session_id is null
      limit 1
    `;
    if (previous && !["rejected", "cancelled"].includes(String(previous.status))) {
      return NextResponse.json({ message: "Pedagogs šim kursam jau ir pieteikts" }, { status: 409 });
    }

    const status = Number(course.approved) >= Number(course.capacity)
      ? "waitlisted"
      : course.approval_required ? "pending" : "approved";

    if (previous) {
      await sql`
        update registrations
        set
          status = ${status}::registration_status,
          registered_at = now(),
          approved_at = case when ${status} = 'approved' then now() else null end
        where id = ${previous.id}
      `;
    } else {
      await sql`
        insert into registrations (course_id, user_id, status, approved_at)
        values (
          ${courseId}::uuid,
          ${userId}::uuid,
          ${status}::registration_status,
          case when ${status} = 'approved' then now() else null end
        )
      `;
    }
    const teacherMessage = status === "approved"
      ? `Jūsu dalība kursā “${String(course.title)}” ir apstiprināta automātiski.`
      : status === "waitlisted"
        ? `Jūs esat pievienots kursa “${String(course.title)}” gaidīšanas rindai.`
        : `Pieteikums kursam “${String(course.title)}” ir saņemts un gaida administratora lēmumu.`;
    await sql.transaction([
      sql`
        insert into notifications (user_id, title, message, href)
        values (
          ${userId}::uuid,
          ${status === "approved" ? "Dalība apstiprināta" : status === "waitlisted" ? "Gaidīšanas rinda" : "Pieteikums saņemts"},
          ${teacherMessage},
          ${`/courses/${courseId}`}
        )
      `,
      sql`
        insert into notifications (recipient_role, title, message, href)
        values (
          'administrators',
          'Jauns kursa pieteikums',
          ${`Saņemts jauns pieteikums kursam “${String(course.title)}”.`},
          '/registrations'
        )
      `,
    ]);

    return NextResponse.json({ registrations: await loadRegistrations() }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās izveidot pieteikumu" },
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
    return NextResponse.json({ message: "Pieteikuma dati nav derīgi" }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [registration] = await sql`
      select registration.id, registration.course_id, registration.user_id, registration.status, course.title
      from registrations registration
      join courses course on course.id = registration.course_id
      where registration.id = ${parsed.data.id}::uuid
    `;
    if (!registration) {
      return NextResponse.json({ message: "Pieteikums nav atrasts" }, { status: 404 });
    }

    if (parsed.data.status === "Apstiprināts" && !["approved", "completed"].includes(String(registration.status))) {
      const [availability] = await sql`
        select capacity,
          (
            select count(*)
            from registrations
            where course_id = courses.id
              and module_id is null
              and session_id is null
              and status in ('approved', 'completed')
          )::int as approved
        from courses
        where id = ${registration.course_id}
      `;
      if (availability && Number(availability.approved) >= Number(availability.capacity)) {
        return NextResponse.json({ message: "Kursā vairs nav brīvu vietu" }, { status: 409 });
      }
    }

    const databaseStatus = statusToDb[parsed.data.status];
    await sql`
      update registrations
      set
        status = ${databaseStatus}::registration_status,
        approved_at = case
          when ${databaseStatus} in ('approved', 'completed') then coalesce(approved_at, now())
          else null
        end
      where id = ${parsed.data.id}::uuid
    `;
    await sql`
      insert into notifications (user_id, title, message, href)
      values (
        ${registration.user_id},
        ${parsed.data.status === "Apstiprināts"
          ? "Dalība apstiprināta"
          : parsed.data.status === "Noraidīts"
            ? "Pieteikums noraidīts"
            : parsed.data.status === "Atcelts"
              ? "Dalība atcelta"
              : "Pieteikuma statuss mainīts"},
        ${`Kursa “${String(registration.title)}” pieteikuma statuss: ${parsed.data.status}.`},
        ${`/courses/${String(registration.course_id)}`}
      )
    `;

    if (["Noraidīts", "Atcelts"].includes(parsed.data.status)) {
      await promoteWaitlisted(String(registration.course_id));
    }

    return NextResponse.json({ registrations: await loadRegistrations() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās atjaunināt pieteikumu" },
      { status: 500 },
    );
  }
}
