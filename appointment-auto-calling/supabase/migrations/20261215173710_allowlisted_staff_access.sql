create table public.clinic_staff_allowlist (
  email text primary key check (email = lower(trim(email))),
  created_at timestamptz not null default now()
);

alter table public.clinic_staff_allowlist enable row level security;
revoke all on public.clinic_staff_allowlist from anon, authenticated;
grant all on public.clinic_staff_allowlist to service_role;

create or replace function public.is_clinic_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.clinic_staff_allowlist
    where email = lower(trim(auth.jwt() ->> 'email'))
  );
$$;

revoke all on function public.is_clinic_staff() from public, anon;
grant execute on function public.is_clinic_staff() to authenticated;

drop policy "staff_authenticated_full_access" on public.doctors;
drop policy "staff_authenticated_full_access" on public.doctor_slots;
drop policy "staff_authenticated_full_access" on public.appointments;
drop policy "staff_authenticated_full_access" on public.call_logs;

create policy "allowlisted_staff_access"
  on public.doctors for all to authenticated
  using ((select public.is_clinic_staff()))
  with check ((select public.is_clinic_staff()));

create policy "allowlisted_staff_access"
  on public.doctor_slots for all to authenticated
  using ((select public.is_clinic_staff()))
  with check ((select public.is_clinic_staff()));

create policy "allowlisted_staff_access"
  on public.appointments for all to authenticated
  using ((select public.is_clinic_staff()))
  with check ((select public.is_clinic_staff()));

create policy "allowlisted_staff_access"
  on public.call_logs for all to authenticated
  using ((select public.is_clinic_staff()))
  with check ((select public.is_clinic_staff()));
