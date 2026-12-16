create table if not exists public.doctors (
  id text primary key,
  doctor_id text unique,
  name text not null,
  department text,
  specialization text,
  phone text,
  email text,
  consultation_timings text,
  status text not null default 'Available',
  room text,
  experience_years integer,
  created_at timestamptz not null default now()
);

create table if not exists public.doctor_slots (
  id uuid primary key default gen_random_uuid(),
  doctor_id text references public.doctors(id) on update cascade on delete set null,
  slot_start timestamptz not null,
  slot_end timestamptz not null,
  is_booked boolean not null default false,
  created_at timestamptz not null default now(),
  unique (doctor_id, slot_start)
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_name text not null,
  phone text not null default '',
  age integer,
  source text,
  status text not null default 'confirmed',
  doctor_id text references public.doctors(id) on update cascade on delete set null,
  slot_id uuid references public.doctor_slots(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.call_logs (
  id uuid primary key default gen_random_uuid(),
  call_id text not null unique,
  phone text not null default '',
  caller_phone text,
  duration_sec integer not null default 0,
  duration_seconds integer,
  summary text not null default '',
  transcript text not null default '',
  outcome text not null default 'info_only',
  recording_url text,
  language text,
  emergency_flag boolean not null default false,
  emergency_detected boolean not null default false,
  human_transfer boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

insert into public.doctors
  (id, doctor_id, name, department, specialization, phone, email, consultation_timings, status, room, experience_years)
values
  ('doc-101', 'DOC-101', 'Dr. Rahul Sharma', 'Cardiology', 'Cardiologist', '+91 98765 43210', 'rahul.sharma@medpulse.clinic', 'Mon-Fri: 09:00 AM - 02:00 PM, 04:00 PM - 07:00 PM', 'Available', 'Rm 304, Cardiology Wing', 14),
  ('doc-102', 'DOC-102', 'Dr. Priya Nair', 'Pediatrics', 'Pediatrician', '+91 98123 45678', 'priya.nair@medpulse.clinic', 'Mon-Sat: 10:00 AM - 01:00 PM, 05:00 PM - 08:00 PM', 'Available', 'Rm 205, Child Care Clinic', 10),
  ('doc-103', 'DOC-103', 'Dr. Kumar Swamy', 'Orthopedics', 'Orthopedic Surgeon', '+91 98450 11223', 'kumar.swamy@medpulse.clinic', 'Tue-Sat: 08:30 AM - 01:30 PM', 'On Leave', 'Rm 112, Orthopedic Suite', 16),
  ('doc-104', 'DOC-104', 'Dr. Anjali Mehta', 'Neurology', 'Neurologist', '+91 98220 99887', 'anjali.mehta@medpulse.clinic', 'Mon-Thu: 11:00 AM - 04:00 PM', 'Available', 'Rm 402, Neuro Wing', 11),
  ('doc-105', 'DOC-105', 'Dr. Rajesh Iyer', 'General Medicine', 'General Physician', '+91 98711 22334', 'rajesh.iyer@medpulse.clinic', 'Mon-Sat: 08:00 AM - 02:00 PM', 'Not Available', 'Rm 101, Primary Triage', 18),
  ('doc-106', 'DOC-106', 'Dr. Sarah Thomas', 'Dermatology', 'Dermatologist', '+91 98990 66778', 'sarah.thomas@medpulse.clinic', 'Wed-Sun: 01:00 PM - 06:00 PM', 'Available', 'Rm 115, Derma Center', 8)
on conflict (id) do nothing;

alter table public.doctors enable row level security;
alter table public.doctor_slots enable row level security;
alter table public.appointments enable row level security;
alter table public.call_logs enable row level security;

revoke all on public.doctors, public.doctor_slots, public.appointments, public.call_logs from anon;
grant select, insert, update, delete on public.doctors, public.doctor_slots, public.appointments, public.call_logs to authenticated;
grant all on public.doctors, public.doctor_slots, public.appointments, public.call_logs to service_role;

create policy "staff_authenticated_full_access"
  on public.doctors for all to authenticated
  using (true) with check (true);

create policy "staff_authenticated_full_access"
  on public.doctor_slots for all to authenticated
  using (true) with check (true);

create policy "staff_authenticated_full_access"
  on public.appointments for all to authenticated
  using (true) with check (true);

create policy "staff_authenticated_full_access"
  on public.call_logs for all to authenticated
  using (true) with check (true);
