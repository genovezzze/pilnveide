import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { ReferenceData } from "@/types";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  kind: z.enum(["institutions", "subjects", "stages", "audiences", "providers"]),
  name: z.string().trim().min(2).max(160),
});

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }

  try {
    const sql = getDb();
    const [institutions, subjects, stages, audiences, providers] = await Promise.all([
      sql`select name from institutions order by name`,
      sql`select name from subjects order by name`,
      sql`select name from education_stages order by name`,
      sql`select name from target_audiences order by name`,
      sql`select name from providers order by name`,
    ]);
    const names = (rows: Record<string, unknown>[]) => rows.map((row) => String(row.name));
    const data: ReferenceData = {
      institutions: names(institutions),
      subjects: names(subjects),
      stages: names(stages),
      audiences: names(audiences),
      providers: names(providers),
    };
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās ielādēt klasifikatorus" },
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
    return NextResponse.json({ message: "Norādiet derīgu nosaukumu" }, { status: 400 });
  }

  try {
    const sql = getDb();
    const { kind, name } = parsed.data;
    if (kind === "institutions") {
      await sql`insert into institutions (name, type) values (${name}, 'cita') on conflict (name) do nothing`;
    } else if (kind === "subjects") {
      await sql`insert into subjects (name) values (${name}) on conflict (name) do nothing`;
    } else if (kind === "stages") {
      await sql`insert into education_stages (name) values (${name}) on conflict (name) do nothing`;
    } else if (kind === "audiences") {
      await sql`insert into target_audiences (name) values (${name}) on conflict (name) do nothing`;
    } else {
      await sql`insert into providers (name, provider_type) values (${name}, 'external') on conflict (name) do nothing`;
    }
    return NextResponse.json({ kind, name }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās pievienot vērtību" },
      { status: 500 },
    );
  }
}
