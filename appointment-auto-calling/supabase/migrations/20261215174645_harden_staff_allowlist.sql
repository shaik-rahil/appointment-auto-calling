drop policy "allowlisted_staff_access" on public.doctors;
drop policy "allowlisted_staff_access" on public.doctor_slots;
drop policy "allowlisted_staff_access" on public.appointments;
drop policy "allowlisted_staff_access" on public.call_logs;

drop function public.is_clinic_staff();

grant select on public.clinic_staff_allowlist to authenticated;

create policy "staff_can_read_own_allowlist_entry"
  on public.clinic_staff_allowlist for select to authenticated
  using (email = lower(trim(auth.jwt() ->> 'email')));

create policy "allowlisted_staff_access"
  on public.doctors for all to authenticated
  using (
    exists (
      select 1
      from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1
      from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );

create policy "allowlisted_staff_access"
  on public.doctor_slots for all to authenticated
  using (
    exists (
      select 1
      from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1
      from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );

create policy "allowlisted_staff_access"
  on public.appointments for all to authenticated
  using (
    exists (
      select 1
      from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1
      from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );

create policy "allowlisted_staff_access"
  on public.call_logs for all to authenticated
  using (
    exists (
      select 1
      from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  )
  with check (
    exists (
      select 1
      from public.clinic_staff_allowlist
      where email = lower(trim(auth.jwt() ->> 'email'))
    )
  );
