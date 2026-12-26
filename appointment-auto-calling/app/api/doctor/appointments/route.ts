import { NextResponse } from 'next/server';
import { getAuthenticatedAccess } from '@/lib/auth';
import { formatKolkataDate, formatKolkataTime } from '@/lib/dateUtils';
import { createClient } from '@/utils/supabase/server';

export async function GET() {
  const access = await getAuthenticatedAccess();
  if (!access || access.role !== 'doctor' || !access.doctorId) {
    return NextResponse.json({ error: 'Doctor sign-in is required.' }, { status: 401 });
  }

  const supabase = await createClient();
  const [{ data: doctor, error: doctorError }, { data: rows, error: appointmentError }] = await Promise.all([
    supabase
      .from('doctors')
      .select('id, name, department, room')
      .eq('id', access.doctorId)
      .maybeSingle(),
    supabase
      .from('appointments')
      .select(`
        id,
        patient_name,
        phone,
        age,
        status,
        source,
        notes,
        created_at,
        appointment_at,
        doctors ( name, department ),
        doctor_slots ( slot_start )
      `)
      .eq('doctor_id', access.doctorId)
      .order('created_at', { ascending: false }),
  ]);

  if (doctorError || appointmentError) {
    const error = doctorError || appointmentError;
    console.error('Unable to load doctor portal data:', error?.message);
    return NextResponse.json({ error: 'Could not load your appointments. Please try again.' }, { status: 500 });
  }

  const appointments = (rows || []).map((row) => {
    const slot = Array.isArray(row.doctor_slots) ? row.doctor_slots[0] : row.doctor_slots;
    const assignedDoctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
    const appointmentTime = row.appointment_at || slot?.slot_start || row.created_at;
    return {
      id: row.id,
      patientName: row.patient_name,
      phone: row.phone,
      age: row.age,
      date: appointmentTime ? formatKolkataDate(appointmentTime) : '',
      time: appointmentTime ? formatKolkataTime(appointmentTime) : '',
      status: row.status || 'scheduled',
      source: row.source || 'Clinic',
      notes: row.notes || '',
      doctorName: assignedDoctor?.name || '',
      department: assignedDoctor?.department || '',
    };
  });

  return NextResponse.json({ doctor, appointments });
}
