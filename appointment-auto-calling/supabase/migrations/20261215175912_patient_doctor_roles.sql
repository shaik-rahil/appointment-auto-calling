alter table public.appointments
  add column if not exists patient_user_id uuid references auth.users(id) on delete set null,
  add column if not exists appointment_at timestamptz;

create table if not exists public.clinic_user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('staff', 'doctor', 'patient')),
  doctor_id text references public.doctors(id) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  check ((role = 'doctor') = (doctor_id is not null))
);

create table if not exists public.patient_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.clinic_user_roles enable row level security;
alter table public.patient_profiles enable row level security;

revoke all on public.clinic_user_roles, public.patient_profiles from anon;
revoke all on public.clinic_user_roles, public.patient_profiles from authenticated;
grant select, insert, update, delete on public.clinic_user_roles to authenticated;
grant select, insert, update on public.patient_profiles to authenticated;
grant all on public.clinic_user_roles, public.patient_profiles to service_role;

create policy "users_read_own_role"
  on public.clinic_user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create policy "staff_manage_roles"
  on public.clinic_user_roles for all to authenticated
  using (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );

create policy "users_manage_own_patient_profile"
  on public.patient_profiles for all to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  );

create policy "staff_manage_patient_profiles"
  on public.patient_profiles for all to authenticated
  using (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );

drop policy "allowlisted_staff_access" on public.doctors;
drop policy "allowlisted_staff_access" on public.doctor_slots;
drop policy "allowlisted_staff_access" on public.appointments;
drop policy "allowlisted_staff_access" on public.call_logs;

create policy "staff_full_doctor_access"
  on public.doctors for all to authenticated
  using (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );

create policy "doctor_reads_own_record"
  on public.doctors for select to authenticated
  using (
    exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid())
        and role = 'doctor'
        and doctor_id = doctors.id
    )
  );

create policy "patients_read_available_doctors"
  on public.doctors for select to authenticated
  using (
    status = 'Available'
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  );

create policy "staff_full_slot_access"
  on public.doctor_slots for all to authenticated
  using (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );

create policy "doctors_read_own_slots"
  on public.doctor_slots for select to authenticated
  using (
    exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid())
        and role = 'doctor'
        and doctor_id = doctor_slots.doctor_id
    )
  );

create policy "patients_read_open_slots"
  on public.doctor_slots for select to authenticated
  using (
    not is_booked
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  );

create policy "staff_full_appointment_access"
  on public.appointments for all to authenticated
  using (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );

create policy "doctors_read_assigned_appointments"
  on public.appointments for select to authenticated
  using (
    exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid())
        and role = 'doctor'
        and doctor_id = appointments.doctor_id
    )
  );

create policy "doctors_update_assigned_appointment_status"
  on public.appointments for update to authenticated
  using (
    exists (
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

create policy "patients_read_own_appointments"
  on public.appointments for select to authenticated
  using (
    patient_user_id = (select auth.uid())
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  );

create policy "patients_book_for_themselves"
  on public.appointments for insert to authenticated
  with check (
    patient_user_id = (select auth.uid())
    and doctor_id is not null
    and appointment_at is not null
    and slot_id is null
    and status = 'scheduled'
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  );

create policy "patients_cancel_own_appointments"
  on public.appointments for update to authenticated
  using (
    patient_user_id = (select auth.uid())
    and status in ('scheduled', 'confirmed')
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  )
  with check (
    patient_user_id = (select auth.uid())
    and status = 'cancelled'
    and exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  );

create policy "staff_full_call_log_access"
  on public.call_logs for all to authenticated
  using (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1 from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );

revoke update on public.appointments from authenticated;
grant update (status) on public.appointments to authenticated;

create unique index if not exists appointments_doctor_appointment_time_unique
  on public.appointments (doctor_id, appointment_at)
  where appointment_at is not null and status <> 'cancelled';

create or replace function public.bootstrap_clinic_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role text;
  assigned_doctor_id text;
begin
  if exists (
    select 1 from public.clinic_staff_allowlist
    where email = lower(trim(new.email))
  ) then
    assigned_role := 'staff';
  else
    select id into assigned_doctor_id
    from public.doctors
    where lower(email) = lower(trim(new.email))
    limit 1;

    assigned_role := case when assigned_doctor_id is null then 'patient' else 'doctor' end;
  end if;

  insert into public.clinic_user_roles (user_id, email, role, doctor_id)
  values (new.id, lower(trim(new.email)), assigned_role, assigned_doctor_id)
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

revoke all on function public.bootstrap_clinic_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_clinic_role on auth.users;
create trigger on_auth_user_created_clinic_role
  after insert on auth.users
  for each row execute function public.bootstrap_clinic_user();

create or replace function public.reserve_patient_appointment_slot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  local_appointment_time timestamp;
  profile_name text;
  profile_phone text;
begin
  if new.patient_user_id is null then
    if new.slot_id is not null and new.appointment_at is null then
      select slot_start into new.appointment_at
      from public.doctor_slots where id = new.slot_id;
    end if;
    return new;
  end if;

  if auth.uid() is null or new.patient_user_id <> auth.uid()
    or not exists (
      select 1 from public.clinic_user_roles
      where user_id = auth.uid() and role = 'patient'
    ) then
    raise exception 'Only the signed-in patient can create their own appointment';
  end if;

  select full_name, phone into profile_name, profile_phone
  from public.patient_profiles where user_id = auth.uid();
  new.patient_name := profile_name;
  new.phone := coalesce(profile_phone, '');

  if new.doctor_id is null or new.appointment_at is null or new.slot_id is not null then
    raise exception 'Choose a doctor and an available appointment time';
  end if;

  if new.appointment_at <= now() then
    raise exception 'Choose an appointment time in the future';
  end if;

  local_appointment_time := new.appointment_at at time zone 'Asia/Kolkata';
  if local_appointment_time::time not in (
    time '10:00', time '10:20', time '10:40',
    time '11:00', time '11:20', time '11:40',
    time '12:00', time '12:20', time '12:40',
    time '14:00', time '14:20', time '14:40',
    time '15:00', time '15:20', time '15:40',
    time '16:00', time '16:20', time '16:40'
  ) then
    raise exception 'That appointment time is not offered by the clinic';
  end if;

  if not exists (
    select 1 from public.doctors
    where id = new.doctor_id and status = 'Available'
  ) then
    raise exception 'That doctor is not currently accepting appointments';
  end if;

  insert into public.doctor_slots (doctor_id, slot_start, slot_end, is_booked)
  values (new.doctor_id, new.appointment_at, new.appointment_at + interval '20 minutes', true)
  on conflict (doctor_id, slot_start) do update
    set is_booked = true
    where public.doctor_slots.is_booked = false
  returning id into new.slot_id;

  if new.slot_id is null then
    raise exception 'That appointment time has just been booked';
  end if;

  return new;
end;
$$;

revoke all on function public.reserve_patient_appointment_slot() from public, anon, authenticated;
drop trigger if exists reserve_patient_appointment_slot on public.appointments;
create trigger reserve_patient_appointment_slot
  before insert on public.appointments
  for each row execute function public.reserve_patient_appointment_slot();

create or replace function public.release_cancelled_appointment_slot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status <> 'cancelled' and new.status = 'cancelled' and new.slot_id is not null then
    update public.doctor_slots set is_booked = false where id = new.slot_id;
  end if;
  return new;
end;
$$;

revoke all on function public.release_cancelled_appointment_slot() from public, anon, authenticated;
drop trigger if exists release_cancelled_appointment_slot on public.appointments;
create trigger release_cancelled_appointment_slot
  after update of status on public.appointments
  for each row execute function public.release_cancelled_appointment_slot();
