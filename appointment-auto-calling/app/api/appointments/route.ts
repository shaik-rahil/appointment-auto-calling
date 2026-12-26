import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { createClient } from '@/utils/supabase/server';
import { getTodayDateStr, formatKolkataDate, formatKolkataTime, getSlotIso } from '@/lib/dateUtils';

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        id,
        patient_name,
        phone,
        age,
        source,
        status,
        doctor_id,
        appointment_at,
        slot_id,
        notes,
        created_at,
        doctors (
          id,
          name,
          department
        ),
        doctor_slots (
          id,
          slot_start,
          slot_end,
          is_booked
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Unable to fetch clinic appointments:', error.message);
      return NextResponse.json({ error: 'Could not load clinic appointments.' }, { status: 500 });
    }

    const mapped = (data || []).map((row: any) => {
      let date = getTodayDateStr();
      let time = '10:00 AM';

      if (row.appointment_at) {
        date = formatKolkataDate(row.appointment_at);
        time = formatKolkataTime(row.appointment_at);
      } else if (row.doctor_slots?.slot_start) {
        date = formatKolkataDate(row.doctor_slots.slot_start);
        time = formatKolkataTime(row.doctor_slots.slot_start);
      } else if (row.notes && row.notes.includes('Booked for ')) {
        const match = row.notes.match(/Booked for (\d{4}-\d{2}-\d{2}) at (.+)/);
        if (match) {
          date = match[1];
          time = match[2];
        }
      } else if (row.created_at) {
        date = formatKolkataDate(row.created_at);
        time = formatKolkataTime(row.created_at);
      }

      const isEmergency = Boolean(
        String(row.source || '').toLowerCase().includes('emergency') ||
        String(row.notes || '').includes('[EMERGENCY]')
      );
      const emergencyNoteMatch = String(row.notes || '').match(/\[EMERGENCY\]\s*([^—]+)/);
      const cleanReason = emergencyNoteMatch
        ? emergencyNoteMatch[1].trim()
        : (row.source ? `Booked via ${row.source}` : 'Clinical Consultation');

      return {
        id: row.id,
        patientName: row.patient_name || 'Patient',
        patientPhone: row.phone || '',
        patientAge: row.age || undefined,
        age: row.age || undefined,
        doctorId: row.doctor_id,
        doctorName: row.doctors?.name || 'Dr. Assigned',
        doctorSpecialization: row.doctors?.department || 'General Consultation',
        date: date,
        time: time,
        reason: cleanReason,
        source: row.source || 'Voice AI',
        notes: row.notes || '',
        isEmergency,
        priority: isEmergency ? 'Emergency' : 'Normal',
        status: row.status ? (row.status.charAt(0).toUpperCase() + row.status.slice(1)) : 'Confirmed',
        createdAt: row.created_at,
      };
    });

    return NextResponse.json({ appointments: mapped });
  } catch (err: any) {
    console.error('API appointments error:', err);
    return NextResponse.json({ error: 'Could not load clinic appointments.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const supabase = await createClient();
    const body = await req.json();
    const {
      patientName,
      patientPhone,
      patientAge,
      age,
      doctorId,
      doctorName,
      doctorSpecialization,
      date,
      time,
      reason,
      status,
    } = body;

    if (
      typeof patientName !== 'string' ||
      !patientName.trim() ||
      typeof doctorId !== 'string' ||
      !doctorId.trim() ||
      typeof date !== 'string' ||
      typeof time !== 'string'
    ) {
      return NextResponse.json({ error: 'Enter a patient name, doctor, date, and appointment time.' }, { status: 400 });
    }

    const rawPhone = patientPhone || body.phone || body.user_phone;
    const cleanPhone = typeof rawPhone === 'string' ? rawPhone.replace(/\D/g, '').slice(-10) : '';
    if (!cleanPhone) {
      return NextResponse.json({ error: 'Enter a valid patient phone number.' }, { status: 400 });
    }
    const apptDate = date;
    const apptTime = time;
    let startIso: string;
    let endIso: string;
    try {
      ({ startIso, endIso } = getSlotIso(apptDate, apptTime));
    } catch {
      return NextResponse.json({ error: 'Choose a valid appointment date and time.' }, { status: 400 });
    }

    const { data: doctor, error: doctorError } = await supabase
      .from('doctors')
      .select('id, name, department, specialization')
      .eq('id', doctorId)
      .maybeSingle();
    if (doctorError) {
      console.error('Unable to verify appointment doctor:', doctorError.message);
      return NextResponse.json({ error: 'Could not verify the selected doctor.' }, { status: 500 });
    }
    if (!doctor) {
      return NextResponse.json({ error: 'The selected doctor was not found.' }, { status: 404 });
    }

    const { data: slot, error: slotError } = await supabase
      .from('doctor_slots')
      .insert({
        doctor_id: doctorId,
        slot_start: startIso,
        slot_end: endIso,
        is_booked: true,
      })
      .select('id')
      .single();

    if (slotError || !slot) {
      if (slotError?.code !== '23505') {
        console.error('Unable to reserve appointment time:', slotError?.message || 'No slot returned.');
      }
      return NextResponse.json(
        { error: slotError?.code === '23505' ? 'That doctor and appointment time are already booked.' : 'Could not reserve this appointment time.' },
        { status: slotError?.code === '23505' ? 409 : 500 }
      );
    }

    const parsedAge = age || patientAge ? parseInt(String(age || patientAge).replace(/\D/g, ''), 10) : null;

    const { data, error } = await supabase.from('appointments').insert({
      patient_name: patientName.trim(),
      phone: cleanPhone,
      age: parsedAge,
      doctor_id: doctorId,
      slot_id: slot.id,
      appointment_at: startIso,
      source: body.isEmergency ? 'Emergency Desk' : (reason || 'Voice AI'),
      status: (status || 'confirmed').toLowerCase(),
      notes: body.isEmergency
        ? `[EMERGENCY] ${reason || 'Urgent emergency case'} — Booked for ${apptDate} at ${apptTime}`
        : `Booked for ${apptDate} at ${apptTime}`,
    }).select().single();

    if (error) {
      const { error: releaseError } = await supabase
        .from('doctor_slots')
        .delete()
        .eq('id', slot.id);
      if (releaseError) {
        console.error('Unable to release appointment slot after booking failure:', releaseError.message);
      }
      const isConflict = error.code === '23505';
      if (!isConflict) console.error('Unable to save clinic appointment:', error.message);
      return NextResponse.json(
        { error: isConflict ? 'That doctor and appointment time are already booked.' : 'Could not save this appointment.' },
        { status: isConflict ? 409 : 500 }
      );
    }

    return NextResponse.json({
      success: true,
      savedToDb: true,
      appointment: {
        id: data.id,
        patientName: data.patient_name,
        patientPhone: data.phone,
        patientAge: data.age,
        age: data.age,
        doctorId: data.doctor_id || doctorId,
        doctorName: doctorName || doctor.name,
        doctorSpecialization: doctorSpecialization || doctor.specialization || doctor.department || 'General Consultation',
        date: apptDate,
        time: apptTime,
        reason: reason || 'Booked via Voice AI',
        status: status || 'Confirmed',
        createdAt: data.created_at,
      }
    });
  } catch (err: unknown) {
    console.error('Clinic appointment creation failed:', err);
    return NextResponse.json({ error: 'Could not save this appointment.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let body: { id?: unknown; status?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'Provide an appointment ID and status.' }, { status: 400 });
    }
    body = parsed as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 });
  }

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  const allowedStatuses = ['scheduled', 'confirmed', 'arrived', 'completed', 'cancelled'];
  const status = typeof body.status === 'string' ? body.status.toLowerCase() : '';
  if (!id || !allowedStatuses.includes(status)) {
    return NextResponse.json({ error: 'Choose a valid appointment and status.' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('appointments')
    .update({ status })
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('Unable to update clinic appointment status:', error.message);
    return NextResponse.json({ error: 'Could not update this appointment.' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Appointment was not found.' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
