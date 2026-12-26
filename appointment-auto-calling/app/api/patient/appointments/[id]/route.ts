import { NextResponse } from 'next/server';
import { getAuthenticatedAccess } from '@/lib/auth';
import { createClient } from '@/utils/supabase/server';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAuthenticatedAccess();
  if (!access || access.role !== 'patient') {
    return NextResponse.json({ error: 'Patient sign-in is required.' }, { status: 401 });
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
  if (body.status !== 'cancelled') {
    return NextResponse.json({ error: 'Patients can only cancel their own appointments.' }, { status: 400 });
  }

  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('appointments')
    .update({ status: 'cancelled' })
    .eq('id', id)
    .eq('patient_user_id', access.user.id)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('Patient appointment cancellation failed:', error.message);
    return NextResponse.json({ error: 'Could not cancel this appointment.' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Appointment was not found or can no longer be cancelled.' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
