create or replace function public.is_verified_clinic_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.clinic_user_roles r
    join public.clinic_staff_allowlist a on a.email = r.email
    where r.user_id = (select auth.uid())
      and r.role = 'staff'
  );
$$;

revoke all on function public.is_verified_clinic_staff() from public, anon;
grant execute on function public.is_verified_clinic_staff() to authenticated;

create or replace function public.bootstrap_clinic_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role text := 'patient';
begin
  if new.invited_at is not null and exists (
    select 1 from public.clinic_staff_allowlist
    where email = lower(trim(new.email))
  ) then
    assigned_role := 'staff';
  end if;

  insert into public.clinic_user_roles (user_id, email, role, doctor_id)
  values (new.id, lower(trim(new.email)), assigned_role, null)
  on conflict (user_id) do nothing;

  if assigned_role = 'patient' then
    insert into public.patient_profiles (user_id, full_name, phone)
    values (
      new.id,
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
      coalesce(trim(new.raw_user_meta_data ->> 'phone'), '')
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

update public.clinic_user_roles r
set role = case
      when u.invited_at is not null and exists (
        select 1 from public.clinic_staff_allowlist a where a.email = r.email
      ) then 'staff'
      else 'patient'
    end,
    doctor_id = null
from auth.users u
where r.user_id = u.id
  and (r.role <> 'patient' or r.doctor_id is not null);

insert into public.patient_profiles (user_id, full_name, phone)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)),
  coalesce(trim(u.raw_user_meta_data ->> 'phone'), '')
from auth.users u
join public.clinic_user_roles r on r.user_id = u.id and r.role = 'patient'
where u.email is not null
on conflict (user_id) do nothing;

drop policy "staff_manage_roles" on public.clinic_user_roles;
create policy "staff_manage_roles"
  on public.clinic_user_roles for all to authenticated
  using ((select public.is_verified_clinic_staff()))
  with check ((select public.is_verified_clinic_staff()));

drop policy "staff_manage_patient_profiles" on public.patient_profiles;
create policy "staff_manage_patient_profiles"
  on public.patient_profiles for all to authenticated
  using ((select public.is_verified_clinic_staff()))
  with check ((select public.is_verified_clinic_staff()));

drop policy "staff_full_doctor_access" on public.doctors;
create policy "staff_full_doctor_access"
  on public.doctors for all to authenticated
  using ((select public.is_verified_clinic_staff()))
  with check ((select public.is_verified_clinic_staff()));

drop policy "staff_full_slot_access" on public.doctor_slots;
create policy "staff_full_slot_access"
  on public.doctor_slots for all to authenticated
  using ((select public.is_verified_clinic_staff()))
  with check ((select public.is_verified_clinic_staff()));

drop policy "staff_full_appointment_access" on public.appointments;
create policy "staff_full_appointment_access"
  on public.appointments for all to authenticated
  using ((select public.is_verified_clinic_staff()))
  with check ((select public.is_verified_clinic_staff()));

drop policy "staff_full_call_log_access" on public.call_logs;
create policy "staff_full_call_log_access"
  on public.call_logs for all to authenticated
  using ((select public.is_verified_clinic_staff()))
  with check ((select public.is_verified_clinic_staff()));

drop policy "doctors_update_assigned_appointment_status" on public.appointments;
create policy "doctors_update_assigned_appointment_status"
  on public.appointments for update to authenticated
  using (
    status in ('scheduled', 'confirmed', 'arrived')
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid())
        and role = 'doctor'
        and doctor_id = appointments.doctor_id
    )
  )
  with check (
    status in ('confirmed', 'completed', 'cancelled', 'arrived')
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid())
        and role = 'doctor'
        and doctor_id = appointments.doctor_id
    )
  );
