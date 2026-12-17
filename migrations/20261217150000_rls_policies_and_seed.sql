-- Fix missing INSERT/UPDATE RLS policies on match_assignments,
-- add atomic cancel_and_promote_backup RPC, and seed default exam_rules.

create policy assignments_insert_student_or_coord on public.match_assignments
  for insert to authenticated
  with check (
    exists (
      select 1 from public.scribe_requests sr
      where sr.id = match_assignments.request_id
        and sr.student_user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.role = 'coordinator'
    )
  );

create policy assignments_update_owner_or_coord on public.match_assignments
  for update to authenticated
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
  )
  with check (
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

-- Atomic BackupChain promotion RPC
create or replace function public.cancel_and_promote_backup(
  p_request_id uuid,
  p_assignment_id uuid,
  p_new_status text default 'cancelled'
)
returns table (promoted_assignment_id uuid, promoted_slot text, request_status text)
language plpgsql
set search_path = ''
as $$
declare
  v_next_id uuid;
  v_next_slot text;
begin
  perform 1 from public.scribe_requests where id = p_request_id for update;

  update public.match_assignments
  set status = p_new_status, responded_at = now()
  where id = p_assignment_id and request_id = p_request_id;

  select id, slot_role into v_next_id, v_next_slot
  from public.match_assignments
  where request_id = p_request_id
    and status = 'queued'
    and slot_role in ('standby_1', 'standby_2')
  order by case slot_role when 'standby_1' then 1 when 'standby_2' then 2 end
  limit 1
  for update;

  if v_next_id is not null then
    update public.match_assignments
    set status = 'offered', offered_at = now()
    where id = v_next_id;

    update public.scribe_requests
    set status = 'open', confirmation_deadline = now() + interval '4 hours', updated_at = now()
    where id = p_request_id;

    return query select v_next_id, v_next_slot, 'open'::text;
  else
    update public.scribe_requests
    set status = 'at_risk', updated_at = now()
    where id = p_request_id;

    return query select null::uuid, null::text, 'at_risk'::text;
  end if;
end;
$$;

grant execute on function public.cancel_and_promote_backup(uuid, uuid, text) to authenticated;

-- Seed default editable exam eligibility rules
insert into public.exam_rules (exam_body, rule_summary, max_scribe_education, same_subject_allowed, source_url)
values
  (
    'CBSE',
    'Scribe must be one step below candidate level or as approved by the exam centre. Please confirm exact rules with your institution.',
    'any',
    true,
    'https://www.cbse.gov.in/'
  ),
  (
    'UPSC / Government',
    'Refer to current DEPwD / UPSC scribe guidelines for qualification limits and own-scribe declarations. Always confirm with your exam body.',
    'graduate',
    true,
    'https://disabilityaffairs.gov.in/'
  ),
  (
    'University / College',
    'Some universities require a scribe from a different subject stream. Check your disability cell circular before the exam.',
    'undergraduate',
    false,
    'https://www.ugc.gov.in/'
  )
on conflict (exam_body) do nothing;
