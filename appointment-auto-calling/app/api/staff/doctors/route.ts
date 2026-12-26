import { NextResponse } from 'next/server';
import { getAuthenticatedAccess } from '@/lib/auth';
import { createClient } from '@/utils/supabase/server';

const doctorStatuses = ['Available', 'Not Available', 'On Leave'] as const;

function mapDoctor(row: Record<string, unknown>) {
  const status = doctorStatuses.includes(row.status as (typeof doctorStatuses)[number])
    ? row.status
    : 'Not Available';

  return {
    id: String(row.id),
    doctorId: String(row.doctor_id || row.id),
    name: String(row.name || ''),
    specialization: String(row.specialization || row.department || ''),
    department: String(row.department || row.specialization || ''),
    phone: String(row.phone || ''),
    email: String(row.email || ''),
    consultationTimings: String(row.consultation_timings || ''),
    status,
    room: String(row.room || ''),
    experienceYears: typeof row.experience_years === 'number' ? row.experience_years : undefined,
  };
}

async function getStaffAccess() {
  const access = await getAuthenticatedAccess();
  return access?.role === 'staff' ? access : null;
}

export async function GET() {
  const access = await getStaffAccess();
  if (!access) {
    return NextResponse.json({ error: 'You must be signed in as clinic staff.' }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('doctors')
    .select('id, doctor_id, name, department, specialization, phone, email, consultation_timings, status, room, experience_years')
    .order('name');

  if (error) {
    console.error('Unable to load clinic doctors:', error.message);
    return NextResponse.json({ error: 'Could not load clinic doctors.' }, { status: 500 });
  }

  return NextResponse.json({ doctors: (data || []).map(mapDoctor) });
}

export async function POST(request: Request) {
  const access = await getStaffAccess();
  if (!access) {
    return NextResponse.json({ error: 'You must be signed in as clinic staff.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'Provide valid doctor details.' }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 });
  }

  const doctorId = typeof body.doctorId === 'string' ? body.doctorId.trim().toUpperCase() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const specialization = typeof body.specialization === 'string' ? body.specialization.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const status = body.status;

  if (!/^DOC-\d+$/.test(doctorId) || !name || !specialization || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: 'Enter a doctor ID, name, specialization, and valid email address.' },
      { status: 400 }
    );
  }
  if (typeof status !== 'string' || !doctorStatuses.includes(status as (typeof doctorStatuses)[number])) {
    return NextResponse.json({ error: 'Choose a valid availability status.' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('doctors')
    .insert({
      id: `doc-${doctorId.slice(4).toLowerCase()}`,
      doctor_id: doctorId,
      name,
      department: typeof body.department === 'string' ? body.department.trim() : specialization,
      specialization,
      phone,
      email,
      consultation_timings: typeof body.consultationTimings === 'string' ? body.consultationTimings.trim() : '',
      status,
      room: typeof body.room === 'string' ? body.room.trim() : '',
    })
    .select('id, doctor_id, name, department, specialization, phone, email, consultation_timings, status, room, experience_years')
    .single();

  if (error) {
    console.error('Unable to create clinic doctor:', error.message);
    const isConflict = error.code === '23505';
    return NextResponse.json(
      { error: isConflict ? 'That doctor ID or email is already in use.' : 'Could not add this doctor.' },
      { status: isConflict ? 409 : 500 }
    );
  }

  return NextResponse.json({ doctor: mapDoctor(data) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const access = await getStaffAccess();
  if (!access) {
    return NextResponse.json({ error: 'You must be signed in as clinic staff.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'Provide valid doctor details.' }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 });
  }

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  if (!id) {
    return NextResponse.json({ error: 'Choose a doctor record to update.' }, { status: 400 });
  }

  const updates: Record<string, string | number | null> = {};
  const fields: Record<string, string> = {
    name: 'name',
    specialization: 'specialization',
    department: 'department',
    phone: 'phone',
    email: 'email',
    consultationTimings: 'consultation_timings',
    room: 'room',
  };

  for (const [inputField, databaseField] of Object.entries(fields)) {
    if (inputField in body) {
      const value = body[inputField];
      if (typeof value !== 'string') {
        return NextResponse.json({ error: `Invalid ${inputField} value.` }, { status: 400 });
      }
      updates[databaseField] = inputField === 'email' ? value.trim().toLowerCase() : value.trim();
    }
  }

  if ('status' in body) {
    if (typeof body.status !== 'string' || !doctorStatuses.includes(body.status as (typeof doctorStatuses)[number])) {
      return NextResponse.json({ error: 'Choose a valid availability status.' }, { status: 400 });
    }
    updates.status = body.status;
  }
  if ('experienceYears' in body) {
    const experience = body.experienceYears;
    if (typeof experience !== 'number' || !Number.isInteger(experience) || experience < 0) {
      return NextResponse.json({ error: 'Enter a valid years-of-experience value.' }, { status: 400 });
    }
    updates.experience_years = experience;
  }
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No doctor changes were provided.' }, { status: 400 });
  }
  if (
    typeof updates.email === 'string' &&
    updates.email !== '' &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)
  ) {
    return NextResponse.json({ error: 'Enter a valid doctor email address.' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('doctors')
    .update(updates)
    .eq('id', id)
    .select('id, doctor_id, name, department, specialization, phone, email, consultation_timings, status, room, experience_years')
    .maybeSingle();

  if (error) {
    console.error('Unable to update clinic doctor:', error.message);
    return NextResponse.json({ error: 'Could not update this doctor.' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Doctor record was not found.' }, { status: 404 });
  }

  return NextResponse.json({ doctor: mapDoctor(data) });
}

export async function DELETE(request: Request) {
  const access = await getStaffAccess();
  if (!access) {
    return NextResponse.json({ error: 'You must be signed in as clinic staff.' }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get('id')?.trim() || '';
  if (!id) {
    return NextResponse.json({ error: 'Choose a doctor record to remove.' }, { status: 400 });
  }

  const supabase = await createClient();
  const { count, error: appointmentError } = await supabase
    .from('appointments')
    .select('id', { count: 'exact', head: true })
    .eq('doctor_id', id);

  if (appointmentError) {
    console.error('Unable to check doctor appointments before removal:', appointmentError.message);
    return NextResponse.json({ error: 'Could not verify whether this doctor has appointments.' }, { status: 500 });
  }
  if (count) {
    return NextResponse.json(
      { error: 'This doctor has appointment records. Change their availability instead of deleting the record.' },
      { status: 409 }
    );
  }

  const { error } = await supabase.from('doctors').delete().eq('id', id);
  if (error) {
    console.error('Unable to remove clinic doctor:', error.message);
    return NextResponse.json({ error: 'Could not remove this doctor.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
