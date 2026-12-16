'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, Plus, Stethoscope } from 'lucide-react';
import { CLINIC_APPOINTMENT_TIMES } from '@/lib/clinicAvailability';
import PortalHeader from '@/app/portal/PortalHeader';

type Doctor = { id: string; name: string; department: string | null };
type Appointment = {
  id: string;
  doctorId: string;
  doctorName: string;
  department: string;
  date: string;
  time: string;
  status: string;
};

function getTodayInClinic() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function getTomorrowInClinic() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
    new Date(Date.now() + 24 * 60 * 60 * 1000)
  );
}

function statusStyle(status: string) {
  if (status === 'cancelled') return 'bg-slate-100 text-slate-600';
  if (status === 'completed') return 'bg-emerald-100 text-emerald-700';
  if (status === 'confirmed' || status === 'arrived') return 'bg-blue-100 text-blue-700';
  return 'bg-amber-100 text-amber-800';
}

export default function PatientPortalPage() {
  const [email, setEmail] = useState('');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTomorrowInClinic);
  const [time, setTime] = useState(CLINIC_APPOINTMENT_TIMES[0]);
  const [availableTimes, setAvailableTimes] = useState<string[]>(CLINIC_APPOINTMENT_TIMES);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);
  const [availabilityVersion, setAvailabilityVersion] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [busyAppointmentId, setBusyAppointmentId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/patient/appointments', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load your portal.');
      setDoctors(result.doctors || []);
      setAppointments(result.appointments || []);
      setDoctorId((current) => current || result.doctors?.[0]?.id || '');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load your portal.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    fetch('/api/auth/session')
      .then(async (response) => response.ok ? response.json() : null)
      .then((result) => setEmail(result?.email || ''))
      .catch(() => undefined);
  }, [loadData]);

  useEffect(() => {
    if (!doctorId || !date) return;
    let isCurrent = true;
    setIsLoadingAvailability(true);
    fetch(`/api/patient/availability?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`, {
      cache: 'no-store',
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not check appointment availability.');
        return result.availableTimes as string[];
      })
      .then((times) => {
        if (!isCurrent) return;
        setAvailableTimes(times);
        setTime((current) => times.includes(current) ? current : (times[0] || ''));
      })
      .catch((availabilityError) => {
        if (isCurrent) {
          setAvailableTimes([]);
          setError(availabilityError instanceof Error ? availabilityError.message : 'Could not check appointment availability.');
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoadingAvailability(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [doctorId, date, availabilityVersion]);

  const upcomingAppointments = useMemo(
    () => appointments.filter((appointment) => !['cancelled', 'completed'].includes(appointment.status)),
    [appointments]
  );

  const handleBook = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsBooking(true);
    try {
      const response = await fetch('/api/patient/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doctorId, date, time }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not book this appointment.');
      setNotice('Appointment booked successfully.');
      await loadData();
      setAvailabilityVersion((version) => version + 1);
    } catch (bookingError) {
      setError(bookingError instanceof Error ? bookingError.message : 'Could not book this appointment.');
    } finally {
      setIsBooking(false);
    }
  };

  const handleCancel = async (appointment: Appointment) => {
    if (!window.confirm(`Cancel your appointment with ${appointment.doctorName}?`)) return;
    setError('');
    setNotice('');
    setBusyAppointmentId(appointment.id);
    try {
      const response = await fetch(`/api/patient/appointments/${appointment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not cancel this appointment.');
      setNotice('Appointment cancelled.');
      await loadData();
      setAvailabilityVersion((version) => version + 1);
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : 'Could not cancel this appointment.');
    } finally {
      setBusyAppointmentId('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalHeader role="Patient portal" email={email} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 to-indigo-800 p-6 text-white shadow-lg shadow-blue-900/10 sm:p-9">
          <div className="relative z-10 max-w-2xl">
            <p className="text-sm font-semibold text-blue-100">Your health, in one place</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Welcome to your care portal</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
              Book a clinic visit and manage your upcoming appointments securely.
            </p>
          </div>
          <div className="absolute -right-8 -top-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -right-2 -top-14 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute bottom-7 right-12 hidden rounded-2xl bg-white/10 p-4 backdrop-blur sm:block">
            <CheckCircle2 className="h-8 w-8 text-blue-100" />
          </div>
        </section>

        {(error || notice) && (
          <div
            role={error ? 'alert' : 'status'}
            className={`mt-5 rounded-xl border p-4 text-sm ${
              error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {error || notice}
          </div>
        )}

        <div className="mt-7 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <section className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Plus className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-950">Book an appointment</h2>
                <p className="mt-1 text-sm text-slate-500">Choose a doctor and an available clinic time.</p>
              </div>
            </div>

            {doctors.length === 0 && !isLoading ? (
              <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                No doctors are currently accepting appointments. Please contact the clinic.
              </p>
            ) : (
              <form onSubmit={handleBook} className="mt-6 space-y-4">
                <label className="block space-y-2 text-sm font-semibold text-slate-700">
                  Doctor
                  <select
                    required
                    value={doctorId}
                    onChange={(event) => setDoctorId(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  >
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.name}{doctor.department ? ` · ${doctor.department}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-2 text-sm font-semibold text-slate-700">
                  Date
                  <input
                    type="date"
                    required
                    min={getTodayInClinic()}
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-3 font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </label>
                <label className="block space-y-2 text-sm font-semibold text-slate-700">
                  Time
                  <select
                    required
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                    disabled={isLoadingAvailability || availableTimes.length === 0}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
                  >
                    {availableTimes.map((clinicTime) => <option key={clinicTime}>{clinicTime}</option>)}
                  </select>
                  <span className="block text-xs font-normal text-slate-500">
                    {isLoadingAvailability
                      ? 'Checking available times…'
                      : availableTimes.length
                        ? 'All times are India Standard Time.'
                        : 'No appointment times are available on this date.'}
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={isBooking || !doctorId || isLoading || isLoadingAvailability || !availableTimes.length}
                  className="w-full rounded-xl bg-blue-700 px-4 py-3 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isBooking ? 'Booking…' : 'Confirm appointment'}
                </button>
              </form>
            )}
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Your appointments</h2>
                <p className="mt-1 text-sm text-slate-500">Only you can see and manage these visits.</p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                {upcomingAppointments.length} active
              </span>
            </div>

            {isLoading ? (
              <div className="mt-6 space-y-3" aria-label="Loading appointments">
                <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
                <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
              </div>
            ) : appointments.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-300 px-5 py-10 text-center">
                <CalendarDays className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-3 font-semibold text-slate-800">No appointments yet</p>
                <p className="mt-1 text-sm text-slate-500">Your booked visits will appear here.</p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {appointments.map((appointment) => {
                  const canCancel = ['scheduled', 'confirmed'].includes(appointment.status);
                  return (
                    <article key={appointment.id} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                            <Stethoscope className="h-5 w-5" />
                          </span>
                          <div>
                            <h3 className="font-bold text-slate-900">{appointment.doctorName}</h3>
                            <p className="mt-0.5 text-sm text-slate-500">{appointment.department}</p>
                          </div>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusStyle(appointment.status)}`}>
                          {appointment.status}
                        </span>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-slate-400" />{appointment.date}</span>
                          <span className="inline-flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-slate-400" />{appointment.time} IST</span>
                        </div>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => void handleCancel(appointment)}
                            disabled={busyAppointmentId === appointment.id}
                            className="text-sm font-semibold text-rose-600 hover:text-rose-800 disabled:opacity-60"
                          >
                            {busyAppointmentId === appointment.id ? 'Cancelling…' : 'Cancel visit'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
