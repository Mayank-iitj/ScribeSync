-- Permanently fix 42P17 infinite recursion in RLS policies across profiles,
-- scribe_requests, match_assignments, exam_rules, and reports_blocks.
-- Uses a dedicated `private` schema (not exposed by /rest/rpc) per AWS Amplify Gen 3 docs.

create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.is_coordinator()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where user_id = auth.uid()
      and role = 'coordinator'
  );
$$;

create or replace function private.is_request_owner(p_request_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.scribe_requests
    where id = p_request_id
      and student_user_id = auth.uid()
  );
$$;

create or replace function private.is_assigned_volunteer(p_request_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.match_assignments
    where request_id = p_request_id
      and volunteer_user_id = auth.uid()
      and status in ('offered', 'accepted')
  );
$$;

grant execute on function private.is_coordinator() to authenticated;
grant execute on function private.is_request_owner(uuid) to authenticated;
grant execute on function private.is_assigned_volunteer(uuid) to authenticated;

-- 1. Replace recursive policies on public.profiles
drop policy if exists profiles_select_own_or_coord on public.profiles;
create policy profiles_select_own_or_coord on public.profiles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_coordinator()
  );

-- 2. Replace recursive policies on public.exam_rules
drop policy if exists exam_rules_coord_insert on public.exam_rules;
create policy exam_rules_coord_insert on public.exam_rules
  for insert to authenticated
  with check (private.is_coordinator());

drop policy if exists exam_rules_coord_update on public.exam_rules;
create policy exam_rules_coord_update on public.exam_rules
  for update to authenticated
  using (private.is_coordinator())
  with check (private.is_coordinator());

-- 3. Replace mutually recursive policies on public.scribe_requests
drop policy if exists requests_select on public.scribe_requests;
create policy requests_select on public.scribe_requests
  for select to authenticated
  using (
    student_user_id = (select auth.uid())
    or private.is_coordinator()
    or private.is_assigned_volunteer(id)
  );

drop policy if exists requests_update_own_or_coord on public.scribe_requests;
create policy requests_update_own_or_coord on public.scribe_requests
  for update to authenticated
  using (
    student_user_id = (select auth.uid())
    or private.is_coordinator()
  )
  with check (
    student_user_id = (select auth.uid())
    or private.is_coordinator()
  );

-- 4. Replace mutually recursive policies on public.match_assignments
drop policy if exists assignments_select on public.match_assignments;
create policy assignments_select on public.match_assignments
  for select to authenticated
  using (
    volunteer_user_id = (select auth.uid())
    or private.is_coordinator()
    or private.is_request_owner(request_id)
  );

drop policy if exists assignments_insert_student_or_coord on public.match_assignments;
create policy assignments_insert_student_or_coord on public.match_assignments
  for insert to authenticated
  with check (
    private.is_coordinator()
    or private.is_request_owner(request_id)
  );

drop policy if exists assignments_update_owner_or_coord on public.match_assignments;
create policy assignments_update_owner_or_coord on public.match_assignments
  for update to authenticated
  using (
    volunteer_user_id = (select auth.uid())
    or private.is_coordinator()
    or private.is_request_owner(request_id)
  )
  with check (
    volunteer_user_id = (select auth.uid())
    or private.is_coordinator()
    or private.is_request_owner(request_id)
  );

-- 5. Replace recursive policy on public.reports_blocks
drop policy if exists reports_select_own_or_coord on public.reports_blocks;
create policy reports_select_own_or_coord on public.reports_blocks
  for select to authenticated
  using (
    reporter_user_id = (select auth.uid())
    or private.is_coordinator()
  );
