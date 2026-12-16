drop policy "patients_read_open_slots" on public.doctor_slots;

create policy "patients_read_slots_for_availability"
  on public.doctor_slots for select to authenticated
  using (
    exists (
      select 1 from public.clinic_user_roles
      where user_id = (select auth.uid()) and role = 'patient'
    )
  );
