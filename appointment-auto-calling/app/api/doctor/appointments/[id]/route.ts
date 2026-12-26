import { NextResponse } from 'next/server';
import { getAuthenticatedAccess } from '@/lib/auth';
import { createClient } from '@/utils/supabase/server';

const allowedStatuses = ['confirmed', 'arrived', 'completed', 'cancelled'] as const;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAuthenticatedAccess();
  if (!access || access.role !== 'doctor' || !access.doctorId) {
    return NextResponse.json({ error: 'Doctor sign-in is required.' }, { status: 401 });
  }

  let body: { status?: unknown };
  try {
    const parsedBody: unknown = await request.json();
    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return NextResponse.json({ error: 'Request must contain valid JSON fields.' }, { status: 400 });
    }
    body = parsedBody as { status?: unknown };
  } catch {
    return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 });
  }
  if (typeof body.status !== 'string' || !allowedStatuses.includes(body.status as (typeof allowedStatuses)[number])) {
    return NextResponse.json({ error: 'Choose a valid appointment status.' }, { status: 400 });
  }

  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('appointments')
    .update({ status: body.status })
    .eq('id', id)
    .eq('doctor_id', access.doctorId)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('Doctor appointment update failed:', error.message);
    return NextResponse.json({ error: 'Could not update this appointment.' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Appointment was not found or can no longer be updated.' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
