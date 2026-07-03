import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";
import { migrateDemoData } from "./migrate-demo-data.mjs";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL nav iestatīts");
}

function splitSql(source) {
  const statements = [];
  let current = "";
  let dollarTag = null;
  let singleQuoted = false;
  let doubleQuoted = false;
  let lineComment = false;
  let blockComment = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (lineComment) {
      current += char;
      if (char === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      current += char;
      if (char === "*" && next === "/") {
        current += next;
        index += 1;
        blockComment = false;
      }
      continue;
    }
    if (dollarTag) {
      if (source.startsWith(dollarTag, index)) {
        current += dollarTag;
        index += dollarTag.length - 1;
        dollarTag = null;
      } else {
        current += char;
      }
      continue;
    }
    if (!singleQuoted && !doubleQuoted && char === "-" && next === "-") {
      current += char + next;
      index += 1;
      lineComment = true;
      continue;
    }
    if (!singleQuoted && !doubleQuoted && char === "/" && next === "*") {
      current += char + next;
      index += 1;
      blockComment = true;
      continue;
    }
    if (!singleQuoted && !doubleQuoted && char === "$") {
      const match = source.slice(index).match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/);
      if (match) {
        dollarTag = match[0];
        current += dollarTag;
        index += dollarTag.length - 1;
        continue;
      }
    }
    if (!doubleQuoted && char === "'" && source[index - 1] !== "\\") singleQuoted = !singleQuoted;
    if (!singleQuoted && char === '"' && source[index - 1] !== "\\") doubleQuoted = !doubleQuoted;
    if (!singleQuoted && !doubleQuoted && char === ";") {
      if (current.trim()) statements.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  if (current.trim()) statements.push(current.trim());
  return statements;
}

const sql = neon(connectionString);
const [status] = await sql`select to_regclass('public.courses') is not null as ready`;

const files = status.ready ? ["database/seed.sql"] : ["database/schema.sql", "database/seed.sql"];
if (status.ready) {
  await sql`alter type public.registration_status add value if not exists 'waitlisted'`;
  await sql`alter table public.user_profiles add column if not exists is_active boolean not null default true`;
  await sql`alter table public.user_profiles add column if not exists updated_at timestamptz not null default now()`;
  await sql`alter table public.instructors add column if not exists user_profile_id uuid references public.user_profiles on delete set null`;
  await sql`create unique index if not exists instructors_user_profile_id_key on public.instructors(user_profile_id) where user_profile_id is not null`;
  await sql`create table if not exists public.professional_roles (id uuid primary key default gen_random_uuid(), name text not null unique)`;
  await sql`
    create table if not exists public.user_profile_professional_roles (
      user_id uuid not null references public.user_profiles on delete cascade,
      professional_role_id uuid not null references public.professional_roles on delete cascade,
      primary key(user_id, professional_role_id)
    )
  `;
  await sql`
    create table if not exists public.user_profile_institutions (
      user_id uuid not null references public.user_profiles on delete cascade,
      institution_id uuid not null references public.institutions on delete cascade,
      primary key(user_id, institution_id)
    )
  `;
  await sql`
    create table if not exists public.user_profile_subjects (
      user_id uuid not null references public.user_profiles on delete cascade,
      subject_id uuid not null references public.subjects on delete cascade,
      primary key(user_id, subject_id)
    )
  `;
  await sql`
    create table if not exists public.user_profile_education_stages (
      user_id uuid not null references public.user_profiles on delete cascade,
      education_stage_id uuid not null references public.education_stages on delete cascade,
      primary key(user_id, education_stage_id)
    )
  `;
  await sql`
    insert into public.professional_roles (name)
    select unnest(array['Pedagogs', 'Metodiķis', 'Kursu vadītājs', 'Mācību jomas vadītājs'])
    on conflict (name) do nothing
  `;
  await sql`
    insert into public.user_profile_professional_roles (user_id, professional_role_id)
    select user_profile.id, professional_role.id
    from public.user_profiles user_profile
    join public.professional_roles professional_role on professional_role.name = 'Pedagogs'
    on conflict do nothing
  `;
  await sql`
    insert into public.user_profile_education_stages (user_id, education_stage_id)
    select id, education_stage_id from public.user_profiles where education_stage_id is not null
    on conflict do nothing
  `;
  await sql`
    insert into public.user_profile_institutions (user_id, institution_id)
    select id, institution_id from public.user_profiles where institution_id is not null
    on conflict do nothing
  `;
  await sql`
    insert into public.user_profile_subjects (user_id, subject_id)
    select id, subject_id from public.user_profiles where subject_id is not null
    on conflict do nothing
  `;
  await sql`
    create unique index if not exists registrations_course_user_unique
    on public.registrations(course_id,user_id) where module_id is null and session_id is null
  `;
  await sql`
    create unique index if not exists certificates_course_user_unique
    on public.certificates(course_id,user_id) where module_id is null
  `;
  await sql`
    create table if not exists public.notifications (
      id uuid primary key default gen_random_uuid(),
      user_id uuid references public.user_profiles on delete cascade,
      recipient_role public.user_role,
      title text not null,
      message text not null,
      href text not null default '/',
      is_read boolean not null default false,
      created_at timestamptz not null default now(),
      check ((user_id is not null) <> (recipient_role is not null))
    )
  `;
  await sql`create index if not exists notifications_user_idx on public.notifications(user_id,created_at desc)`;
  await sql`create index if not exists notifications_role_idx on public.notifications(recipient_role,created_at desc)`;
  await sql`
    create table if not exists public.platform_settings (
      id text primary key default 'main',
      annual_minimum numeric(6,2) not null default 36 check(annual_minimum > 0),
      conflict_detection boolean not null default true,
      email_notifications boolean not null default false,
      checked_questions integer[] not null default '{}',
      updated_at timestamptz not null default now()
    )
  `;
  await sql`insert into public.platform_settings (id) values ('main') on conflict (id) do nothing`;
  await sql`
    create unique index if not exists conflict_logs_pair_type_unique
    on public.conflict_logs(conflict_type,least(session_id,related_session_id),greatest(session_id,related_session_id))
  `;
  const [dataStatus] = await sql`select exists(select 1 from public.courses) as seeded`;
  if (dataStatus.seeded) {
    console.log("Neon shēma un sākuma dati jau ir izveidoti.");
    const result = await migrateDemoData(connectionString);
    console.log(`Demo kursu migrācija pabeigta: ${result.totals.courses} kursi, ${result.totals.sessions} norises.`);
    process.exit(0);
  }
  console.log("Neon shēma jau ir izveidota; turpinu ar sākuma datiem.");
}

for (const file of files) {
  const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
  const statements = splitSql(source);
  await sql.transaction(statements.map((statement) => sql.query(statement)));
  console.log(`${file}: izpildīti ${statements.length} SQL vaicājumi.`);
}

const result = await migrateDemoData(connectionString);
console.log(`Demo kursu migrācija pabeigta: ${result.totals.courses} kursi, ${result.totals.sessions} norises.`);
console.log("Neon datubāze ir gatava.");
