-- ScribeSync Initial Schema for AWS Amplify Gen 3 Postgres
-- Rules followed from aws-amplify skill:
--   1. Tables in public schema
--   2. Explicit GRANTs to authenticated / anon
--   3. RLS enabled on every table, policies wrap auth.uid() as (select auth.uid())
--   4. No disability certificate uploads; minimum data collection

-- 1. Profiles (18+ verified, role-based)
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id text unique not null default auth.uid(),
  role text not null check (role in ('student', 'volunteer', 'coordinator')),
  display_name text not null,
  city text not null,
  area text default '',
  contact_channel text, -- exposed only after match acceptance via security-checked query/RPC
  education_level text check (education_level in ('high_school', 'undergraduate', 'graduate', 'postgraduate', 'other')),
  subjects text[] not null default '{}',
  languages text[] not null default '{}',
  availability jsonb not null default '[]'::jsonb,
  is_18_plus boolean not null default false check (is_18_plus = true),
  consent_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by uuid references public.profiles(id),
  reliability_score numeric(4,2) not null default 100.00,
  is_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_user_id on public.profiles(user_id);
create index idx_profiles_role_city on public.profiles(role, city);

grant select, insert, update, delete on public.profiles to authenticated;
alter table public.profiles enable row level security;

create policy profiles_select_own_or_coord on public.profiles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
  );

create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy profiles_delete_own on public.profiles
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 2. Editable Exam Eligibility Rules (never hard-coded)
create table public.exam_rules (
  id uuid primary key default gen_random_uuid(),
  exam_body text unique not null,
  rule_summary text not null,
  max_scribe_education text not null,
  same_subject_allowed boolean not null default true,
  source_url text not null,
  updated_at timestamptz not null default now()
);

grant select on public.exam_rules to anon, authenticated;
grant insert, update on public.exam_rules to authenticated;
alter table public.exam_rules enable row level security;

create policy exam_rules_read_all on public.exam_rules
  for select to anon, authenticated
  using (true);

create policy exam_rules_coord_insert on public.exam_rules
  for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
  );

create policy exam_rules_coord_update on public.exam_rules
  for update to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
  );

-- 3. Scribe Requests
create table public.scribe_requests (
  id uuid primary key default gen_random_uuid(),
  student_user_id text not null default auth.uid(),
  exam_body text not null,
  exam_name text not null,
  exam_date date not null,
  start_time time not null,
  duration_mins integer not null check (duration_mins between 30 and 480),
  venue text not null,
  city text not null,
  area text default '',
  subject text not null,
  language text not null,
  notes text default '',
  institution_confirmed boolean not null default false,
  status text not null default 'open' check (status in ('open', 'matched', 'at_risk', 'completed', 'cancelled')),
  confirmation_deadline timestamptz not null,
  matched_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_scribe_requests_student on public.scribe_requests(student_user_id);

grant select, insert, update, delete on public.scribe_requests to authenticated;
alter table public.scribe_requests enable row level security;

-- 4. BackupChain Match Assignments
create table public.match_assignments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.scribe_requests(id) on delete cascade,
  volunteer_user_id text not null,
  slot_role text not null check (slot_role in ('primary', 'standby_1', 'standby_2')),
  status text not null default 'queued' check (status in ('queued', 'offered', 'accepted', 'declined', 'cancelled', 'expired')),
  match_reasons jsonb not null default '[]'::jsonb,
  match_score numeric(5,2) not null default 0,
  offered_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  unique (request_id, volunteer_user_id),
  unique (request_id, slot_role)
);

create index idx_assignments_volunteer on public.match_assignments(volunteer_user_id);
create index idx_assignments_request on public.match_assignments(request_id);

grant select, insert, update on public.match_assignments to authenticated;
alter table public.match_assignments enable row level security;

-- Policies for scribe_requests (student, offered/accepted volunteer, coordinator)
create policy requests_select on public.scribe_requests
  for select to authenticated
  using (
    student_user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
    or exists (
      select 1 from public.match_assignments ma
      where ma.request_id = scribe_requests.id
        and ma.volunteer_user_id = (select auth.uid())
        and ma.status in ('offered', 'accepted')
    )
  );

create policy requests_insert_own on public.scribe_requests
  for insert to authenticated
  with check (student_user_id = (select auth.uid()));

create policy requests_update_own_or_coord on public.scribe_requests
  for update to authenticated
  using (
    student_user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
  )
  with check (
    student_user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
  );

-- Policies for match_assignments
create policy assignments_select on public.match_assignments
  for select to authenticated
  using (
    volunteer_user_id = (select auth.uid())
    or exists (
      select 1 from public.scribe_requests sr
      where sr.id = match_assignments.request_id
        and sr.student_user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
  );

-- 5. Reports & Blocks
create table public.reports_blocks (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id text not null default auth.uid(),
  target_user_id text not null,
  reason text not null,
  block_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index idx_reports_reporter on public.reports_blocks(reporter_user_id);

grant select, insert on public.reports_blocks to authenticated;
alter table public.reports_blocks enable row level security;

create policy reports_select_own_or_coord on public.reports_blocks
  for select to authenticated
  using (
    reporter_user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
  );

create policy reports_insert_own on public.reports_blocks
  for insert to authenticated
  with check (reporter_user_id = (select auth.uid()));

-- 6. Atomic acceptance RPC (prevents simultaneous acceptance race conditions)
create or replace function public.accept_assignment(p_assignment_id uuid)
returns table (accepted boolean, message text)
language plpgsql
set search_path = ''
as $$
declare
  v_request_id uuid;
  v_caller text := auth.uid();
begin
  select ma.request_id into v_request_id
  from public.match_assignments ma
  where ma.id = p_assignment_id
    and ma.volunteer_user_id = v_caller
  for update;

  if v_request_id is null then
    return query select false, 'Assignment not found for volunteer';
    return;
  end if;

  perform 1 from public.scribe_requests where id = v_request_id for update;

  if exists (
    select 1 from public.match_assignments
    where request_id = v_request_id and status = 'accepted'
  ) then
    return query select false, 'Slot already accepted by another volunteer';
    return;
  end if;

  update public.match_assignments
  set status = 'accepted', responded_at = now()
  where id = p_assignment_id
    and volunteer_user_id = v_caller
    and status = 'offered';

  if not found then
    return query select false, 'Assignment is no longer offered';
    return;
  end if;

  update public.scribe_requests
  set status = 'matched', matched_at = coalesce(matched_at, now()), updated_at = now()
  where id = v_request_id;

  return query select true, 'Accepted';
end;
$$;

grant execute on function public.accept_assignment(uuid) to authenticated;
