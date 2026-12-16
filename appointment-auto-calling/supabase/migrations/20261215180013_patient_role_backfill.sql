drop policy "patients_book_for_themselves" on public.appointments;

create policy "patients_book_for_themselves"
  on public.appointments for insert to authenticated
  with check (
    patient_user_id = (select auth.uid())
    and doctor_id is not null
    and appointment_at is not null
    and status = 'scheduled'
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  );

insert into public.clinic_user_roles (user_id, email, role, doctor_id)
select
  u.id,
  lower(trim(u.email)),
  case
    when staff.email is not null then 'staff'
    when doctor.id is not null then 'doctor'
    else 'patient'
  end,
  case when staff.email is null then doctor.id else null end
from auth.users u
left join public.clinic_staff_allowlist staff
  on staff.email = lower(trim(u.email))
left join lateral (
  select d.id
  from public.doctors d
  where lower(d.email) = lower(trim(u.email))
  limit 1
) doctor on true
where u.email is not null
on conflict (user_id) do nothing;

insert into public.patient_profiles (user_id, full_name, phone)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)),
  coalesce(trim(u.raw_user_meta_data ->> 'phone'), '')
from auth.users u
join public.clinic_user_roles r on r.user_id = u.id and r.role = 'patient'
where u.email is not null
on conflict (user_id) do nothing;
