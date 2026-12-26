import { NextResponse } from 'next/server';
import { getAuthenticatedAccess } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase-admin';
import { createClient } from '@/utils/supabase/server';

export async function GET() {
  const access = await getAuthenticatedAccess();
  if (!access || access.role !== 'staff') {
    return NextResponse.json({ error: 'You must be signed in as clinic staff.' }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('doctors')
    .select('id, name, email')
    .order('name');

  if (error) {
    console.error('Unable to load clinic doctors for invitations:', error.message);
    return NextResponse.json({ error: 'Could not load doctor records.' }, { status: 500 });
  }
  return NextResponse.json({ doctors: data || [] });
}

export async function POST(request: Request) {
  const access = await getAuthenticatedAccess();
  if (!access || access.role !== 'staff') {
    return NextResponse.json({ error: 'You must be signed in as clinic staff.' }, { status: 401 });
  }

  let body: { email?: unknown; role?: unknown; doctorId?: unknown };
  try {
    const parsedBody: unknown = await request.json();
    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return NextResponse.json({ error: 'Request must contain valid JSON fields.' }, { status: 400 });
    }
    body = parsedBody as { email?: unknown; role?: unknown; doctorId?: unknown };
  } catch {
    return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const role = body.role;
  const doctorId = typeof body.doctorId === 'string' ? body.doctorId : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (role !== 'doctor' && role !== 'staff')) {
    return NextResponse.json({ error: 'Enter a valid email and choose a doctor or staff role.' }, { status: 400 });
  }
  if (role === 'doctor' && !doctorId) {
    return NextResponse.json({ error: 'Choose the doctor record to link to this account.' }, { status: 400 });
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Supabase admin configuration is missing.' },
      { status: 503 }
    );
  }

  let doctorName: string | null = null;
  if (role === 'doctor') {
    const { data: doctor, error: doctorError } = await admin
      .from('doctors')
      .select('id, name, email')
      .eq('id', doctorId)
      .maybeSingle();

    if (doctorError) {
      console.error('Unable to verify doctor invite:', doctorError.message);
      return NextResponse.json({ error: 'Could not verify the selected doctor record.' }, { status: 500 });
    }
    if (!doctor || doctor.email?.trim().toLowerCase() !== email) {
      return NextResponse.json(
        { error: 'The email must match the email on the selected doctor record.' },
        { status: 400 }
      );
    }
    doctorName = doctor.name;
  }

  let addedToAllowlist = false;
  if (role === 'staff') {
    const { data: existingStaff, error: lookupError } = await admin
      .from('clinic_staff_allowlist')
      .select('email')
      .eq('email', email)
      .maybeSingle();
    if (lookupError) {
      console.error('Unable to check staff allowlist:', lookupError.message);
      return NextResponse.json({ error: 'Could not prepare the staff invitation.' }, { status: 500 });
    }
    if (!existingStaff) {
      const { error: allowlistError } = await admin
        .from('clinic_staff_allowlist')
        .insert({ email });
      if (allowlistError) {
        console.error('Unable to allowlist staff invite:', allowlistError.message);
        return NextResponse.json({ error: 'Could not prepare the staff invitation.' }, { status: 500 });
      }
      addedToAllowlist = true;
    }
  }

  const { data: invitation, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: role === 'doctor' ? { doctor_id: doctorId } : {},
    redirectTo: new URL('/auth/callback?next=%2F', request.url).toString(),
  });

  if (inviteError || !invitation.user) {
    if (addedToAllowlist) {
      const { error: rollbackError } = await admin
        .from('clinic_staff_allowlist')
        .delete()
        .eq('email', email);
      if (rollbackError) {
        console.error('Failed to roll back staff allowlist after invite failure:', rollbackError.message);
      }
    }
    return NextResponse.json(
      { error: inviteError?.message || 'Supabase did not return an invited user.' },
      { status: 400 }
    );
  }

  const { error: roleError } = await admin
    .from('clinic_user_roles')
    .upsert(
      {
        user_id: invitation.user.id,
        email,
        role,
        doctor_id: role === 'doctor' ? doctorId : null,
      },
      { onConflict: 'user_id' }
    );
  if (roleError) {
    console.error('Unable to assign invited clinic role:', roleError.message);
    return NextResponse.json(
      { error: 'The invitation was sent, but the account role could not be assigned. Contact the administrator.' },
      { status: 500 }
    );
  }

  const { error: profileError } = await admin
    .from('patient_profiles')
    .delete()
    .eq('user_id', invitation.user.id);
  if (profileError) {
    console.error('Unable to remove patient profile from privileged invite:', profileError.message);
    return NextResponse.json(
      { error: 'The invitation was sent, but account setup needs administrator attention.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    message: `${doctorName ? `${doctorName} was` : 'The invitation was'} sent to ${email}.`,
  });
}
