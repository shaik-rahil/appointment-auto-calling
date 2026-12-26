import { createClient } from '@/utils/supabase/server';

export type ClinicRole = 'staff' | 'doctor' | 'patient';

export async function getAuthenticatedAccess() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && error.name !== 'AuthSessionMissingError') {
    throw error;
  }

  if (!data.user) {
    return null;
  }

  const { data: roleEntry, error: roleError } = await supabase
    .from('clinic_user_roles')
    .select('role, doctor_id')
    .maybeSingle();

  if (roleError) {
    throw roleError;
  }

  if (!roleEntry || !['staff', 'doctor', 'patient'].includes(roleEntry.role)) {
    return null;
  }

  if (roleEntry.role === 'staff') {
    const { data: staffEntry, error: authorizationError } = await supabase
      .from('clinic_staff_allowlist')
      .select('email')
      .maybeSingle();
    if (authorizationError) {
      throw authorizationError;
    }
    return staffEntry ? { user: data.user, role: 'staff' as const, doctorId: null } : null;
  }

  return {
    user: data.user,
    role: roleEntry.role as Exclude<ClinicRole, 'staff'>,
    doctorId: roleEntry.doctor_id,
  };
}

export async function getAuthenticatedUser() {
  const access = await getAuthenticatedAccess();
  return access?.role === 'staff' ? access.user : null;
}
