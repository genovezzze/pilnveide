import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { ReferenceData } from "@/types";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  kind: z.enum(["institutions", "subjects", "stages", "audiences", "providers", "professionalRoles"]),
  name: z.string().trim().min(2).max(160),
});

const updateSchema = createSchema.extend({
  oldName: z.string().trim().min(2).max(160),
});

const deleteSchema = createSchema;

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }

  try {
    const sql = getDb();
    const [institutions, subjects, stages, audiences, providers, professionalRoles] = await Promise.all([
      sql`select name from institutions order by name`,
      sql`select name from subjects order by name`,
      sql`select name from education_stages order by name`,
      sql`select name from target_audiences order by name`,
      sql`select name from providers order by name`,
      sql`select name from professional_roles order by (name = 'Pedagogs') desc, name`,
    ]);
    const names = (rows: Record<string, unknown>[]) => rows.map((row) => String(row.name));
    const data: ReferenceData = {
      institutions: names(institutions),
      subjects: names(subjects),
      stages: names(stages),
      audiences: names(audiences),
      providers: names(providers),
      professionalRoles: names(professionalRoles),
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
    } else if (kind === "providers") {
      await sql`insert into providers (name, provider_type) values (${name}, 'external') on conflict (name) do nothing`;
    } else {
      await sql`insert into professional_roles (name) values (${name}) on conflict (name) do nothing`;
    }
    return NextResponse.json({ kind, name }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās pievienot vērtību" },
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
    return NextResponse.json({ message: "Norādiet derīgu nosaukumu" }, { status: 400 });
  }

  try {
    const sql = getDb();
    const { kind, oldName, name } = parsed.data;
    let rows: Record<string, unknown>[] = [];
    if (kind === "institutions") {
      rows = await sql`update institutions set name = ${name} where name = ${oldName} returning id`;
    } else if (kind === "subjects") {
      rows = await sql`update subjects set name = ${name} where name = ${oldName} returning id`;
    } else if (kind === "stages") {
      rows = await sql`update education_stages set name = ${name} where name = ${oldName} returning id`;
    } else if (kind === "audiences") {
      rows = await sql`update target_audiences set name = ${name} where name = ${oldName} returning id`;
    } else if (kind === "providers") {
      rows = await sql`update providers set name = ${name} where name = ${oldName} returning id`;
    } else {
      rows = await sql`update professional_roles set name = ${name} where name = ${oldName} returning id`;
    }
    if (!rows.length) {
      return NextResponse.json({ message: "Vērtība nav atrasta" }, { status: 404 });
    }
    return NextResponse.json({ kind, oldName, name });
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    return NextResponse.json(
      { message: code === "23505" ? "Šāds nosaukums jau pastāv" : error instanceof Error ? error.message : "Neizdevās labot vērtību" },
      { status: code === "23505" ? 409 : 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  const parsed = deleteSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Dzēšamā vērtība nav derīga" }, { status: 400 });
  }

  try {
    const sql = getDb();
    const { kind, name } = parsed.data;
    let rows: Record<string, unknown>[] = [];
    if (kind === "institutions") {
      rows = await sql`
        select id, (
          (select count(*) from user_profiles where institution_id = institutions.id) +
          (select count(*) from user_profile_institutions where institution_id = institutions.id)
        )::int as usage_count
        from institutions where name = ${name}
      `;
    } else if (kind === "subjects") {
      rows = await sql`
        select id, (
          (select count(*) from user_profiles where subject_id = subjects.id) +
          (select count(*) from user_profile_subjects where subject_id = subjects.id) +
          (select count(*) from course_subjects where subject_id = subjects.id)
        )::int as usage_count
        from subjects where name = ${name}
      `;
    } else if (kind === "stages") {
      rows = await sql`
        select id, (
          (select count(*) from user_profiles where education_stage_id = education_stages.id) +
          (select count(*) from user_profile_education_stages where education_stage_id = education_stages.id) +
          (select count(*) from course_education_stages where education_stage_id = education_stages.id)
        )::int as usage_count
        from education_stages where name = ${name}
      `;
    } else if (kind === "audiences") {
      rows = await sql`
        select id, (select count(*) from course_target_audiences where target_audience_id = target_audiences.id)::int as usage_count
        from target_audiences where name = ${name}
      `;
    } else if (kind === "providers") {
      rows = await sql`
        select id, (
          (select count(*) from courses where provider_id = providers.id) +
          (select count(*) from instructors where provider_id = providers.id)
        )::int as usage_count
        from providers where name = ${name}
      `;
    } else {
      rows = await sql`
        select id, (select count(*) from user_profile_professional_roles where professional_role_id = professional_roles.id)::int as usage_count
        from professional_roles where name = ${name}
      `;
    }

    const item = rows[0];
    if (!item) {
      return NextResponse.json({ message: "Vērtība nav atrasta" }, { status: 404 });
    }
    if (Number(item.usage_count) > 0) {
      return NextResponse.json(
        { message: `Vērtību “${name}” nevar dzēst, jo tā tiek izmantota ${Number(item.usage_count)} vietās. Vispirms noņemiet šīs piesaistes.` },
        { status: 409 },
      );
    }

    if (kind === "institutions") {
      await sql`delete from institutions where id = ${item.id}`;
    } else if (kind === "subjects") {
      await sql`delete from subjects where id = ${item.id}`;
    } else if (kind === "stages") {
      await sql`delete from education_stages where id = ${item.id}`;
    } else if (kind === "audiences") {
      await sql`delete from target_audiences where id = ${item.id}`;
    } else if (kind === "providers") {
      await sql`delete from providers where id = ${item.id}`;
    } else {
      await sql`delete from professional_roles where id = ${item.id}`;
    }
    return NextResponse.json({ kind, name });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās dzēst vērtību" },
      { status: 500 },
    );
  }
}
