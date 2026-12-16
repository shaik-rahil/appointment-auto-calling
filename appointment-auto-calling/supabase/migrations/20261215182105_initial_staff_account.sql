insert into public.clinic_staff_allowlist (email)
values ('vipvip9390@gmail.com')
on conflict (email) do nothing;

update public.clinic_user_roles r
set role = 'staff', doctor_id = null
from auth.users u
where u.id = r.user_id
  and lower(u.email) = 'vipvip9390@gmail.com'
  and u.email_confirmed_at is not null
  and exists (
    select 1 from public.clinic_staff_allowlist a
    where a.email = lower(u.email)
  );

delete from public.patient_profiles p
using public.clinic_user_roles r, auth.users u
where p.user_id = r.user_id
  and u.id = r.user_id
  and r.role = 'staff'
  and lower(u.email) = 'vipvip9390@gmail.com';
