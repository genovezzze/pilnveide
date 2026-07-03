-- Ventspils pedagogu profesionālās pilnveides platforma
-- Palaist Neon SQL Editor. Autorizācija un piekļuves kontrole notiek lietotnes servera pusē.
create extension if not exists pgcrypto;

create type public.user_role as enum ('pedagogs','administrators','kursu_vaditajs');
create type public.provider_type as enum ('internal','external');
create type public.course_type as enum ('pilnais_kurss','obligatais_minimums','modulis','atsevisks_kurss');
create type public.course_status as enum ('draft','planned','published','completed','cancelled');
create type public.session_format as enum ('klatiene','tiesaiste','hibrids');
create type public.registration_status as enum ('pending','approved','waitlisted','rejected','cancelled','completed');
create type public.conflict_severity as enum ('low','medium','high');

create table public.institutions (
  id uuid primary key default gen_random_uuid(), name text not null unique, type text not null,
  address text, contact_person text, email text
);
create table public.subjects (id uuid primary key default gen_random_uuid(), name text not null unique);
create table public.education_stages (id uuid primary key default gen_random_uuid(), name text not null unique);
create table public.target_audiences (id uuid primary key default gen_random_uuid(), name text not null unique, description text);
create table public.providers (
  id uuid primary key default gen_random_uuid(), name text not null unique, provider_type provider_type not null,
  contact_person text, email text, phone text
);
create table public.instructors (
  id uuid primary key default gen_random_uuid(), full_name text not null, provider_id uuid references public.providers on delete set null,
  user_profile_id uuid unique, email text, phone text, specialization text, notes text
);
create table public.user_profiles (
  id uuid primary key default gen_random_uuid(), full_name text not null, email text not null unique,
  role user_role not null default 'pedagogs', institution_id uuid references public.institutions on delete set null,
  subject_id uuid references public.subjects on delete set null, education_stage_id uuid references public.education_stages on delete set null,
  phone text, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.instructors
  add constraint instructors_user_profile_id_fkey foreign key (user_profile_id) references public.user_profiles on delete set null;
create table public.professional_roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);
create table public.user_profile_professional_roles (
  user_id uuid not null references public.user_profiles on delete cascade,
  professional_role_id uuid not null references public.professional_roles on delete cascade,
  primary key(user_id, professional_role_id)
);
create table public.user_profile_institutions (
  user_id uuid not null references public.user_profiles on delete cascade,
  institution_id uuid not null references public.institutions on delete cascade,
  primary key(user_id, institution_id)
);
create table public.user_profile_subjects (
  user_id uuid not null references public.user_profiles on delete cascade,
  subject_id uuid not null references public.subjects on delete cascade,
  primary key(user_id, subject_id)
);
create table public.user_profile_education_stages (
  user_id uuid not null references public.user_profiles on delete cascade,
  education_stage_id uuid not null references public.education_stages on delete cascade,
  primary key(user_id, education_stage_id)
);
create table public.courses (
  id uuid primary key default gen_random_uuid(), title text not null, description text not null default '',
  course_type course_type not null, total_hours numeric(6,2) not null check(total_hours > 0),
  minimum_hours numeric(6,2) not null default 0 check(minimum_hours >= 0), provider_id uuid references public.providers on delete set null,
  instructor_id uuid references public.instructors on delete set null, status course_status not null default 'draft',
  approval_required boolean not null default false, capacity integer not null check(capacity > 0),
  created_by uuid references public.user_profiles on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.course_modules (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  title text not null, description text not null default '', hours numeric(6,2) not null check(hours > 0),
  module_order integer not null default 1, can_be_combined boolean not null default false,
  related_course_id uuid references public.courses on delete set null, status course_status not null default 'draft'
);
create table public.course_target_audiences (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  target_audience_id uuid not null references public.target_audiences on delete cascade, unique(course_id,target_audience_id)
);
create table public.course_subjects (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  subject_id uuid not null references public.subjects on delete cascade, unique(course_id,subject_id)
);
create table public.course_education_stages (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  education_stage_id uuid not null references public.education_stages on delete cascade, unique(course_id,education_stage_id)
);
create table public.course_sessions (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  module_id uuid references public.course_modules on delete set null, title text not null, start_datetime timestamptz not null,
  end_datetime timestamptz not null, location text, online_link text, format session_format not null,
  capacity integer not null check(capacity > 0), instructor_id uuid references public.instructors on delete set null,
  status course_status not null default 'planned', notes text, check(end_datetime > start_datetime)
);
create index course_sessions_time_idx on public.course_sessions(start_datetime,end_datetime);
create table public.registrations (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  module_id uuid references public.course_modules on delete set null, session_id uuid references public.course_sessions on delete set null,
  user_id uuid not null references public.user_profiles on delete cascade, status registration_status not null default 'pending',
  registered_at timestamptz not null default now(), approved_by uuid references public.user_profiles on delete set null,
  approved_at timestamptz, rejection_reason text, notes text, unique(course_id,module_id,session_id,user_id)
);
create unique index registrations_course_user_unique
  on public.registrations(course_id,user_id) where module_id is null and session_id is null;
create table public.attendance (
  id uuid primary key default gen_random_uuid(), session_id uuid not null references public.course_sessions on delete cascade,
  user_id uuid not null references public.user_profiles on delete cascade, attended boolean not null default false,
  hours_counted numeric(6,2) not null default 0, notes text, unique(session_id,user_id)
);
create table public.certificates (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.user_profiles on delete cascade,
  course_id uuid not null references public.courses on delete cascade, module_id uuid references public.course_modules on delete set null,
  hours numeric(6,2) not null check(hours >= 0), completed_at timestamptz not null default now(), certificate_url text
);
create unique index certificates_course_user_unique
  on public.certificates(course_id,user_id) where module_id is null;
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.user_profiles on delete cascade,
  recipient_role user_role,
  title text not null,
  message text not null,
  href text not null default '/',
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  check ((user_id is not null) <> (recipient_role is not null))
);
create index notifications_user_idx on public.notifications(user_id,created_at desc);
create index notifications_role_idx on public.notifications(recipient_role,created_at desc);
create table public.platform_settings (
  id text primary key default 'main',
  annual_minimum numeric(6,2) not null default 36 check(annual_minimum > 0),
  conflict_detection boolean not null default true,
  email_notifications boolean not null default false,
  checked_questions integer[] not null default '{}',
  updated_at timestamptz not null default now()
);
insert into public.platform_settings (id) values ('main') on conflict (id) do nothing;
create table public.conflict_logs (
  id uuid primary key default gen_random_uuid(), conflict_type text not null, course_id uuid references public.courses on delete cascade,
  session_id uuid references public.course_sessions on delete cascade, related_session_id uuid references public.course_sessions on delete cascade,
  description text not null, severity conflict_severity not null, created_at timestamptz not null default now(), resolved boolean not null default false
);
create unique index conflict_logs_pair_type_unique
  on public.conflict_logs(conflict_type,least(session_id,related_session_id),greatest(session_id,related_session_id));

-- SQL līmeņa pārklāšanās vaicājums (start A < end B AND end A > start B)
create or replace function public.find_session_conflicts(p_session_id uuid)
returns table(related_session_id uuid, same_instructor boolean, same_location boolean)
language sql stable as $$
  select other.id, other.instructor_id = current.instructor_id,
         nullif(lower(other.location),'') = nullif(lower(current.location),'')
  from public.course_sessions current
  join public.course_sessions other on other.id <> current.id
    and current.start_datetime < other.end_datetime and current.end_datetime > other.start_datetime
  where current.id = p_session_id and other.status not in ('cancelled','completed');
$$;
