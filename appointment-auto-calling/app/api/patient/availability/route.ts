import { NextResponse } from 'next/server';
import { getAuthenticatedAccess } from '@/lib/auth';
import { CLINIC_APPOINTMENT_TIMES } from '@/lib/clinicAvailability';
import { formatKolkataTime } from '@/lib/dateUtils';
import { createClient } from '@/utils/supabase/server';

export async function GET(request: Request) {
  const access = await getAuthenticatedAccess();
  if (!access || access.role !== 'patient') {
    return NextResponse.json({ error: 'Patient sign-in is required.' }, { status: 401 });
  }

  const url = new URL(request.url);
  const doctorId = url.searchParams.get('doctorId') || '';
  const date = url.searchParams.get('date') || '';
  if (!doctorId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Choose a doctor and a valid date.' }, { status: 400 });
  }

  const dayStart = new Date(`${date}T00:00:00+05:30`);
  if (Number.isNaN(dayStart.getTime()) || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(dayStart) !== date) {
    return NextResponse.json({ error: 'Choose a valid date.' }, { status: 400 });
  }
  const startIso = dayStart.toISOString();
  const endIso = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000 - 1).toISOString();
  const supabase = await createClient();

  const { data: doctor, error: doctorError } = await supabase
    .from('doctors')
    .select('id')
    .eq('id', doctorId)
    .eq('status', 'Available')
    .maybeSingle();
  if (doctorError) {
    console.error('Unable to verify doctor availability:', doctorError.message);
    return NextResponse.json({ error: 'Could not check the selected doctor.' }, { status: 500 });
  }
  if (!doctor) {
    return NextResponse.json({ error: 'This doctor is not currently accepting appointments.' }, { status: 404 });
  }

  const { data: slots, error: slotError } = await supabase
    .from('doctor_slots')
    .select('slot_start')
    .eq('doctor_id', doctorId)
    .eq('is_booked', true)
    .gte('slot_start', startIso)
    .lte('slot_start', endIso);
  if (slotError) {
    console.error('Unable to check appointment slots:', slotError.message);
    return NextResponse.json({ error: 'Could not check appointment times.' }, { status: 500 });
  }

  const bookedTimes = new Set((slots || []).map((slot) => formatKolkataTime(slot.slot_start)));
  const now = Date.now();
  const availableTimes = CLINIC_APPOINTMENT_TIMES.filter((time) => {
    if (bookedTimes.has(time)) return false;
    const timeParts = time.match(/^(\d{1,2}):(\d{2}) (AM|PM)$/);
    if (!timeParts) return false;
    let hours = Number(timeParts[1]);
    if (timeParts[3] === 'PM' && hours < 12) hours += 12;
    if (timeParts[3] === 'AM' && hours === 12) hours = 0;
    const slotInstant = new Date(`${date}T${String(hours).padStart(2, '0')}:${timeParts[2]}:00+05:30`).getTime();
    return slotInstant > now;
  });

  return NextResponse.json({ availableTimes });
}
