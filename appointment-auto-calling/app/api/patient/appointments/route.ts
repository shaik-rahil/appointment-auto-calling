import { NextResponse } from 'next/server';
import { getAuthenticatedAccess } from '@/lib/auth';
import { CLINIC_APPOINTMENT_TIMES } from '@/lib/clinicAvailability';
import { formatKolkataDate, formatKolkataTime, getSlotIso } from '@/lib/dateUtils';
import { createClient } from '@/utils/supabase/server';

export async function GET() {
  const access = await getAuthenticatedAccess();
  if (!access || access.role !== 'patient') {
    return NextResponse.json({ error: 'Patient sign-in is required.' }, { status: 401 });
  }

  const supabase = await createClient();
  const [{ data: doctors, error: doctorError }, { data: rows, error: appointmentError }] = await Promise.all([
    supabase
      .from('doctors')
      .select('id, name, department, status')
      .eq('status', 'Available')
      .order('name'),
    supabase
      .from('appointments')
      .select(`
        id,
        doctor_id,
        appointment_at,
        status,
        source,
        created_at,
        doctors ( name, department ),
        doctor_slots ( slot_start )
      `)
      .eq('patient_user_id', access.user.id)
      .order('created_at', { ascending: false }),
  ]);

  if (doctorError || appointmentError) {
    const error = doctorError || appointmentError;
    console.error('Unable to load patient portal data:', error?.message);
    return NextResponse.json({ error: 'Could not load your appointments. Please try again.' }, { status: 500 });
  }

  const appointments = (rows || []).map((row) => {
    const slot = Array.isArray(row.doctor_slots) ? row.doctor_slots[0] : row.doctor_slots;
    const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
    const appointmentTime = row.appointment_at || slot?.slot_start || row.created_at;
    return {
      id: row.id,
      doctorId: row.doctor_id,
      doctorName: doctor?.name || 'Clinic doctor',
      department: doctor?.department || 'Consultation',
      date: appointmentTime ? formatKolkataDate(appointmentTime) : '',
      time: appointmentTime ? formatKolkataTime(appointmentTime) : '',
      status: row.status || 'scheduled',
      source: row.source || 'Patient Portal',
    };
  });

  return NextResponse.json({ doctors: doctors || [], appointments });
}

export async function POST(request: Request) {
  const access = await getAuthenticatedAccess();
  if (!access || access.role !== 'patient') {
    return NextResponse.json({ error: 'Patient sign-in is required.' }, { status: 401 });
  }

  let body: { doctorId?: unknown; date?: unknown; time?: unknown };
  try {
    const parsedBody: unknown = await request.json();
    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return NextResponse.json({ error: 'Request must contain valid JSON fields.' }, { status: 400 });
    }
    body = parsedBody as { doctorId?: unknown; date?: unknown; time?: unknown };
  } catch {
    return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 });
  }

  const doctorId = typeof body.doctorId === 'string' ? body.doctorId : '';
  const date = typeof body.date === 'string' ? body.date : '';
  const time = typeof body.time === 'string' ? body.time : '';
  if (!doctorId || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !CLINIC_APPOINTMENT_TIMES.includes(time)) {
    return NextResponse.json({ error: 'Choose a doctor, date, and offered appointment time.' }, { status: 400 });
  }

  let startIso: string;
  try {
    const parsedDate = new Date(`${date}T00:00:00+05:30`);
    if (Number.isNaN(parsedDate.getTime()) || formatKolkataDate(parsedDate) !== date) {
      return NextResponse.json({ error: 'Choose a valid appointment date.' }, { status: 400 });
    }
    startIso = getSlotIso(date, time).startIso;
  } catch {
    return NextResponse.json({ error: 'Choose a valid appointment date and time.' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('appointments')
    .insert({
      patient_user_id: access.user.id,
      doctor_id: doctorId,
      appointment_at: startIso,
      source: 'Patient Portal',
      status: 'scheduled',
    })
    .select('id')
    .single();

  if (error) {
    const isConflict = error.code === '23505' || /just been booked|not currently accepting/i.test(error.message);
    if (!isConflict) {
      console.error('Patient appointment booking failed:', error.message);
    }
    return NextResponse.json(
      { error: isConflict ? 'That time is no longer available. Please choose another slot.' : 'Could not book your appointment.' },
      { status: isConflict ? 409 : 400 }
    );
  }

  return NextResponse.json({ appointmentId: data.id }, { status: 201 });
}
