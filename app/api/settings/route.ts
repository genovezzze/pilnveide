import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { PlatformSettings } from "@/types";

export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  annualMinimum: z.number().positive().max(1000),
  conflictDetection: z.boolean(),
  emailNotifications: z.boolean(),
  checkedQuestions: z.array(z.number().int().min(0).max(100)).max(100),
});

async function loadSettings(): Promise<PlatformSettings> {
  const sql = getDb();
  const [row] = await sql`
    select annual_minimum::float8, conflict_detection, email_notifications, checked_questions
    from platform_settings where id = 'main'
  `;
  return {
    annualMinimum: Number(row?.annual_minimum ?? 36),
    conflictDetection: row?.conflict_detection !== false,
    emailNotifications: Boolean(row?.email_notifications),
    checkedQuestions: (row?.checked_questions as number[] | undefined) ?? [],
  };
}

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  try {
    return NextResponse.json({ settings: await loadSettings() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās ielādēt iestatījumus" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  const parsed = settingsSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Iestatījumu dati nav derīgi" }, { status: 400 });
  }
  try {
    const sql = getDb();
    await sql`
      insert into platform_settings (
        id, annual_minimum, conflict_detection, email_notifications, checked_questions, updated_at
      )
      values (
        'main', ${parsed.data.annualMinimum}, ${parsed.data.conflictDetection},
        ${parsed.data.emailNotifications}, ${parsed.data.checkedQuestions}, now()
      )
      on conflict (id) do update set
        annual_minimum = excluded.annual_minimum,
        conflict_detection = excluded.conflict_detection,
        email_notifications = excluded.email_notifications,
        checked_questions = excluded.checked_questions,
        updated_at = now()
    `;
    return NextResponse.json({ settings: await loadSettings() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās saglabāt iestatījumus" },
      { status: 500 },
    );
  }
}
