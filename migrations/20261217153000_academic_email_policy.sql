-- Enforce official academic email addresses on profiles at the database level
alter table public.profiles
  add column if not exists academic_email text;

alter table public.profiles
  drop constraint if exists profiles_academic_email_check;

alter table public.profiles
  add constraint profiles_academic_email_check
  check (
    academic_email is null
    or academic_email ~* '^[^\s@]+@[^\s@]+\.(edu(\.[a-z]{2})?|ac\.[a-z]{2}|ernet\.in|res\.in|nic\.in)$'
  );
