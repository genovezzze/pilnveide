import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { Conflict } from "@/types";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  id: z.string().uuid(),
  resolved: z.boolean(),
});

type SessionRow = {
  id: unknown; course_id: unknown; course_title: unknown; title: unknown;
  start_datetime: unknown; end_datetime: unknown; location: unknown;
  instructor_id: unknown; audiences: unknown;
};

const severityToDb = { Augsta: "high", Vidēja: "medium", Zema: "low" } as const;
const severityFromDb: Record<string, Conflict["severity"]> = { high: "Augsta", medium: "Vidēja", low: "Zema" };

async function synchronizeConflicts() {
  const sql = getDb();
  const [configuration] = await sql`select conflict_detection from platform_settings where id = 'main'`;
  if (configuration?.conflict_detection === false) {
    await sql`update conflict_logs set resolved = true where resolved = false`;
    return;
  }
  const sessions = await sql`
    select
      session.id::text,
      session.course_id::text,
      course.title as course_title,
      session.title,
      session.start_datetime,
      session.end_datetime,
      coalesce(session.location, '') as location,
      session.instructor_id::text,
      coalesce((
        select json_agg(audience.name)
        from course_target_audiences link
        join target_audiences audience on audience.id = link.target_audience_id
        where link.course_id = course.id
      ), '[]'::json) as audiences
    from course_sessions session
    join courses course on course.id = session.course_id
    where session.status not in ('cancelled', 'completed')
    order by session.start_datetime
  ` as SessionRow[];

  const derived: Array<{
    type: Conflict["type"]; severity: Conflict["severity"];
    sessionId: string; relatedSessionId: string; description: string;
  }> = [];
  const add = (
    type: Conflict["type"],
    severity: Conflict["severity"],
    first: SessionRow,
    second: SessionRow,
    reason: string,
  ) => derived.push({
    type,
    severity,
    sessionId: String(first.id),
    relatedSessionId: String(second.id),
    description: `“${String(first.title)}” un “${String(second.title)}” pārklājas laikā: ${reason}.`,
  });

  for (let firstIndex = 0; firstIndex < sessions.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < sessions.length; secondIndex += 1) {
      const first = sessions[firstIndex];
      const second = sessions[secondIndex];
      if (new Date(String(first.start_datetime)) >= new Date(String(second.end_datetime))
        || new Date(String(first.end_datetime)) <= new Date(String(second.start_datetime))) continue;
      if (first.instructor_id && first.instructor_id === second.instructor_id) {
        add("Vadītājs", "Augsta", first, second, "viens kursu vadītājs");
      }
      if (String(first.location).trim() && String(first.location).trim().toLocaleLowerCase("lv-LV") === String(second.location).trim().toLocaleLowerCase("lv-LV")) {
        add("Telpa", "Vidēja", first, second, `viena norises vieta — ${String(first.location)}`);
      }
      if (first.course_id === second.course_id) {
        add("Modulis", "Augsta", first, second, `viena kursa “${String(first.course_title)}” norises`);
      }
      const sharedAudiences = (first.audiences as string[]).filter((audience) => (second.audiences as string[]).includes(audience));
      if (sharedAudiences.length) {
        add("Mērķauditorija", "Augsta", first, second, `kopīga mērķauditorija — ${sharedAudiences.join(", ")}`);
      }
    }
  }

  const activeKeys = new Set(derived.map((item) => `${item.type}|${[item.sessionId, item.relatedSessionId].sort().join("|")}`));
  const existing = await sql`select id::text, conflict_type, session_id::text, related_session_id::text from conflict_logs`;
  for (const item of derived) {
    const key = `${item.type}|${[item.sessionId, item.relatedSessionId].sort().join("|")}`;
    const found = existing.some((row) => `${String(row.conflict_type)}|${[String(row.session_id), String(row.related_session_id)].sort().join("|")}` === key);
    if (!found) {
      await sql`
        insert into conflict_logs (
          conflict_type, session_id, related_session_id, description, severity
        )
        values (
          ${item.type}, ${item.sessionId}::uuid, ${item.relatedSessionId}::uuid,
          ${item.description}, ${severityToDb[item.severity]}::conflict_severity
        )
        on conflict do nothing
      `;
    }
  }
  for (const row of existing) {
    const key = `${String(row.conflict_type)}|${[String(row.session_id), String(row.related_session_id)].sort().join("|")}`;
    if (!activeKeys.has(key)) {
      await sql`update conflict_logs set resolved = true where id = ${row.id}::uuid`;
    }
  }
}

async function loadConflicts(): Promise<Conflict[]> {
  const sql = getDb();
  const rows = await sql`
    select id::text, conflict_type, severity, session_id::text, related_session_id::text, description, resolved
    from conflict_logs
    order by resolved, created_at desc
  `;
  return rows.map((row) => ({
    id: String(row.id),
    type: String(row.conflict_type) as Conflict["type"],
    severity: severityFromDb[String(row.severity)] ?? "Vidēja",
    sessionId: String(row.session_id),
    relatedSessionId: String(row.related_session_id),
    description: String(row.description),
    resolved: Boolean(row.resolved),
  }));
}

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  try {
    await synchronizeConflicts();
    return NextResponse.json({ conflicts: await loadConflicts() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās analizēt konfliktus" },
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
    return NextResponse.json({ message: "Konflikta dati nav derīgi" }, { status: 400 });
  }
  try {
    const sql = getDb();
    const rows = await sql`
      update conflict_logs set resolved = ${parsed.data.resolved}
      where id = ${parsed.data.id}::uuid
      returning id
    `;
    if (!rows.length) return NextResponse.json({ message: "Konflikts nav atrasts" }, { status: 404 });
    return NextResponse.json({ conflicts: await loadConflicts() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās atjaunināt konfliktu" },
      { status: 500 },
    );
  }
}
