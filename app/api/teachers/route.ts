import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { ProfessionalRole, TeacherInput, UserProfile } from "@/types";

export const dynamic = "force-dynamic";

const teacherSchema = z.object({
  fullName: z.string().trim().min(3).max(160),
  email: z.string().trim().email().max(254).transform((value) => value.toLocaleLowerCase("lv-LV")),
  institutions: z.array(z.string().trim().min(2).max(200)).min(1).max(30)
    .transform((values) => Array.from(new Set(values))),
  subjects: z.array(z.string().trim().min(2).max(160)).min(1).max(30)
    .transform((values) => Array.from(new Set(values))),
  educationStages: z.array(z.string().trim().min(2).max(160)).min(1).max(20)
    .transform((values) => Array.from(new Set(values))),
  roles: z.array(z.string().trim().min(2).max(100)).min(1).max(20)
    .transform((values) => Array.from(new Set(["Pedagogs", ...values]))),
  phone: z.string().trim().max(40).optional().default(""),
});

const createSchema = z.object({
  teachers: z.array(teacherSchema).min(1).max(500),
});

const updateSchema = teacherSchema.extend({
  id: z.string().uuid(),
  isActive: z.boolean(),
});

async function loadTeachers() {
  const sql = getDb();
  const rows = await sql`
    select
      u.id::text,
      u.full_name,
      u.email,
      u.phone,
      u.is_active,
      coalesce((
        select json_agg(institution.name order by institution.name)
        from user_profile_institutions user_institution
        join institutions institution on institution.id = user_institution.institution_id
        where user_institution.user_id = u.id
      ), case when i.id is not null then json_build_array(i.name) else '[]'::json end) as institutions,
      coalesce((
        select json_agg(subject.name order by subject.name)
        from user_profile_subjects user_subject
        join subjects subject on subject.id = user_subject.subject_id
        where user_subject.user_id = u.id
      ), case when s.id is not null then json_build_array(s.name) else '[]'::json end) as subjects,
      coalesce((
        select json_agg(stage.name order by stage.name)
        from user_profile_education_stages user_stage
        join education_stages stage on stage.id = user_stage.education_stage_id
        where user_stage.user_id = u.id
      ), case when es.id is not null then json_build_array(es.name) else '[]'::json end) as education_stages,
      coalesce((
        select json_agg(professional_role.name order by (professional_role.name = 'Pedagogs') desc, professional_role.name)
        from user_profile_professional_roles user_role
        join professional_roles professional_role on professional_role.id = user_role.professional_role_id
        where user_role.user_id = u.id
      ), json_build_array('Pedagogs')) as roles,
      coalesce((
        select sum(certificate.hours)::float8
        from certificates certificate
        where certificate.user_id = u.id
      ), 0) as completed_hours
    from user_profiles u
    left join institutions i on i.id = u.institution_id
    left join subjects s on s.id = u.subject_id
    left join education_stages es on es.id = u.education_stage_id
    where u.role = 'pedagogs'
    order by u.is_active desc, u.full_name
  `;

  return rows.map((row): UserProfile => {
    const institutions = row.institutions as string[];
    const subjects = row.subjects as string[];
    const educationStages = row.education_stages as string[];
    return {
      id: String(row.id),
      fullName: String(row.full_name),
      email: String(row.email),
      role: "pedagogs",
      institution: institutions[0] ?? "",
      institutions,
      subject: subjects[0] ?? "",
      subjects,
      educationStage: educationStages[0] ?? "",
      educationStages,
      roles: row.roles as ProfessionalRole[],
      phone: row.phone ? String(row.phone) : undefined,
      completedHours: Number(row.completed_hours),
      isActive: Boolean(row.is_active),
    };
  });
}

async function resolveReferences(items: TeacherInput[]) {
  const sql = getDb();
  const [institutions, subjects, stages, roles] = await Promise.all([
    sql`select id, name from institutions`,
    sql`select id, name from subjects`,
    sql`select id, name from education_stages`,
    sql`select id, name from professional_roles`,
  ]);
  const institutionIds = new Map(institutions.map((row) => [String(row.name), row.id]));
  const subjectIds = new Map(subjects.map((row) => [String(row.name), row.id]));
  const stageIds = new Map(stages.map((row) => [String(row.name), row.id]));
  const roleIds = new Map(roles.map((row) => [String(row.name), row.id]));

  return items.map((teacher) => {
    const selectedInstitutionIds = teacher.institutions.map((institution) => {
      const institutionId = institutionIds.get(institution);
      if (!institutionId) throw new Error(`Iestāde “${institution}” nav atrasta`);
      return institutionId;
    });
    const selectedSubjectIds = teacher.subjects.map((subject) => {
      const subjectId = subjectIds.get(subject);
      if (!subjectId) throw new Error(`Priekšmets “${subject}” nav atrasts`);
      return subjectId;
    });
    const selectedStageIds = teacher.educationStages.map((stage) => {
      const stageId = stageIds.get(stage);
      if (!stageId) throw new Error(`Izglītības posms “${stage}” nav atrasts`);
      return stageId;
    });
    const selectedRoleIds = teacher.roles.map((role) => {
      const roleId = roleIds.get(role);
      if (!roleId) throw new Error(`Loma “${role}” nav atrasta`);
      return roleId;
    });
    return { teacher, institutionIds: selectedInstitutionIds, subjectIds: selectedSubjectIds, stageIds: selectedStageIds, roleIds: selectedRoleIds };
  });
}

async function syncTeacherRelations(userId: unknown, teacher: TeacherInput, institutionIds: unknown[], subjectIds: unknown[], stageIds: unknown[], roleIds: unknown[]) {
  const sql = getDb();
  await sql.transaction([
    sql`delete from user_profile_education_stages where user_id = ${userId}`,
    sql`delete from user_profile_professional_roles where user_id = ${userId}`,
    sql`delete from user_profile_institutions where user_id = ${userId}`,
    sql`delete from user_profile_subjects where user_id = ${userId}`,
    ...institutionIds.map((institutionId) => sql`
      insert into user_profile_institutions (user_id, institution_id)
      values (${userId}, ${institutionId})
    `),
    ...subjectIds.map((subjectId) => sql`
      insert into user_profile_subjects (user_id, subject_id)
      values (${userId}, ${subjectId})
    `),
    ...stageIds.map((stageId) => sql`
      insert into user_profile_education_stages (user_id, education_stage_id)
      values (${userId}, ${stageId})
    `),
    ...roleIds.map((roleId) => sql`
      insert into user_profile_professional_roles (user_id, professional_role_id)
      values (${userId}, ${roleId})
    `),
  ]);

  if (teacher.roles.includes("Kursu vadītājs")) {
    const [existing] = await sql`
      select id from instructors
      where user_profile_id = ${userId}
        or (user_profile_id is null and lower(coalesce(email, '')) = lower(${teacher.email}))
      order by user_profile_id nulls last
      limit 1
    `;
    if (existing) {
      await sql`
        update instructors set
          user_profile_id = ${userId},
          full_name = ${teacher.fullName},
          email = ${teacher.email},
          phone = ${teacher.phone || null}
        where id = ${existing.id}
      `;
    } else {
      await sql`
        insert into instructors (user_profile_id, full_name, email, phone)
        values (${userId}, ${teacher.fullName}, ${teacher.email}, ${teacher.phone || null})
      `;
    }
  }
}

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  try {
    return NextResponse.json({ teachers: await loadTeachers() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās ielādēt pedagogus" },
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
    return NextResponse.json({ message: "Pedagogu dati nav derīgi", issues: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const sql = getDb();
    const resolved = await resolveReferences(parsed.data.teachers);
    for (const { teacher, institutionIds, subjectIds, stageIds, roleIds } of resolved) {
      const [stored] = await sql`
        insert into user_profiles (
          full_name, email, role, institution_id, subject_id, education_stage_id, phone, is_active
        )
        values (
          ${teacher.fullName}, ${teacher.email}, 'pedagogs', ${institutionIds[0]},
          ${subjectIds[0]}, ${stageIds[0]}, ${teacher.phone || null}, true
        )
        on conflict (email) do update set
          full_name = excluded.full_name,
          role = 'pedagogs',
          institution_id = excluded.institution_id,
          subject_id = excluded.subject_id,
          education_stage_id = excluded.education_stage_id,
          phone = excluded.phone,
          is_active = true,
          updated_at = now()
        returning id
      `;
      await syncTeacherRelations(stored.id, teacher, institutionIds, subjectIds, stageIds, roleIds);
    }
    const emails = new Set(parsed.data.teachers.map((teacher) => teacher.email));
    const teachers = (await loadTeachers()).filter((teacher) => emails.has(teacher.email));
    return NextResponse.json({ teachers }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās saglabāt pedagogus" },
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
    return NextResponse.json({ message: "Pedagoga dati nav derīgi", issues: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [{ teacher, institutionIds, subjectIds, stageIds, roleIds }] = await resolveReferences([parsed.data]);
    const result = await sql`
      update user_profiles set
        full_name = ${teacher.fullName},
        email = ${teacher.email},
        institution_id = ${institutionIds[0]},
        subject_id = ${subjectIds[0]},
        education_stage_id = ${stageIds[0]},
        phone = ${teacher.phone || null},
        is_active = ${parsed.data.isActive},
        updated_at = now()
      where id = ${parsed.data.id}::uuid and role = 'pedagogs'
      returning id
    `;
    if (!result.length) return NextResponse.json({ message: "Pedagogs nav atrasts" }, { status: 404 });
    await syncTeacherRelations(parsed.data.id, teacher, institutionIds, subjectIds, stageIds, roleIds);
    const updated = (await loadTeachers()).find((item) => item.id === parsed.data.id);
    return NextResponse.json({ teacher: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Neizdevās saglabāt pedagogu";
    const status = message.includes("user_profiles_email_key") ? 409 : 500;
    return NextResponse.json({ message: status === 409 ? "Šāds e-pasts jau tiek izmantots" : message }, { status });
  }
}
