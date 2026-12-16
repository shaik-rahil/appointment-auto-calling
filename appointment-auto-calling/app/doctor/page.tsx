'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, Clock3, Stethoscope, UserRound } from 'lucide-react';
import PortalHeader from '@/app/portal/PortalHeader';

type Doctor = { name: string; department: string | null; room: string | null };
type Appointment = {
  id: string;
  patientName: string;
  phone: string;
  age: number | null;
  date: string;
  time: string;
  status: string;
  source: string;
  notes: string;
};

const statusActions: { status: string; label: string }[] = [
  { status: 'confirmed', label: 'Confirm' },
  { status: 'arrived', label: 'Mark arrived' },
  { status: 'completed', label: 'Complete' },
];

function statusStyle(status: string) {
  if (status === 'cancelled') return 'bg-slate-100 text-slate-600';
  if (status === 'completed') return 'bg-emerald-100 text-emerald-700';
  if (status === 'confirmed' || status === 'arrived') return 'bg-blue-100 text-blue-700';
  return 'bg-amber-100 text-amber-800';
}

export default function DoctorPortalPage() {
  const [email, setEmail] = useState('');
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyAppointmentId, setBusyAppointmentId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/doctor/appointments', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load your clinical workspace.');
      setDoctor(result.doctor);
      setAppointments(result.appointments || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load your clinical workspace.');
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

  const activeAppointments = useMemo(
    () => appointments.filter((appointment) => !['cancelled', 'completed'].includes(appointment.status)),
    [appointments]
  );

  const updateStatus = async (appointment: Appointment, status: string) => {
    setError('');
    setNotice('');
    setBusyAppointmentId(appointment.id);
    try {
      const response = await fetch(`/api/doctor/appointments/${appointment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update this appointment.');
      setNotice(`Appointment marked ${status}.`);
      await loadData();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not update this appointment.');
    } finally {
      setBusyAppointmentId('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalHeader role="Doctor portal" email={email} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-3xl bg-gradient-to-r from-indigo-800 to-slate-900 p-6 text-white shadow-lg shadow-indigo-950/10 sm:p-9">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-sm font-semibold text-indigo-200">Clinical workspace</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                {doctor?.name || 'Doctor portal'}
              </h1>
              <p className="mt-2 text-sm text-indigo-100">
                {[doctor?.department, doctor?.room].filter(Boolean).join(' · ') || 'Your assigned appointments'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">Appointments to see</p>
              <p className="mt-1 text-3xl font-bold">{activeAppointments.length}</p>
            </div>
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

        <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-950">Assigned appointments</h2>
              <p className="mt-1 text-sm text-slate-500">Patient details are limited to your own schedule.</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              {appointments.length} total
            </span>
          </div>

          {isLoading ? (
            <div className="mt-6 space-y-3" aria-label="Loading appointments">
              <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
            </div>
          ) : appointments.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 px-5 py-12 text-center">
              <CalendarDays className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 font-semibold text-slate-800">No appointments assigned</p>
              <p className="mt-1 text-sm text-slate-500">New bookings assigned to you will appear here.</p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {appointments.map((appointment) => {
                const isActive = !['cancelled', 'completed'].includes(appointment.status);
                return (
                  <article key={appointment.id} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                          <UserRound className="h-5 w-5" />
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-slate-950">{appointment.patientName || 'Patient'}</h3>
                            {appointment.age ? <span className="text-xs text-slate-500">Age {appointment.age}</span> : null}
                          </div>
                          <a href={`tel:${appointment.phone}`} className="mt-1 inline-block text-sm text-blue-700 hover:underline">
                            {appointment.phone || 'No phone number'}
                          </a>
                        </div>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusStyle(appointment.status)}`}>
                        {appointment.status}
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-slate-400" />{appointment.date}</span>
                        <span className="inline-flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-slate-400" />{appointment.time} IST</span>
                        <span className="inline-flex items-center gap-1.5"><Stethoscope className="h-4 w-4 text-slate-400" />{appointment.source}</span>
                      </div>
                      {isActive && (
                        <div className="flex flex-wrap gap-2">
                          {statusActions
                            .filter((action) => action.status !== appointment.status)
                            .map((action) => (
                              <button
                                key={action.status}
                                type="button"
                                onClick={() => void updateStatus(appointment, action.status)}
                                disabled={busyAppointmentId === appointment.id}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-50"
                              >
                                {action.status === 'completed' && <Check className="h-3.5 w-3.5" />}
                                {busyAppointmentId === appointment.id ? 'Saving…' : action.label}
                              </button>
                            ))}
                          <button
                            type="button"
                            onClick={() => void updateStatus(appointment, 'cancelled')}
                            disabled={busyAppointmentId === appointment.id}
                            className="rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                    {appointment.notes && (
                      <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-600">
                        {appointment.notes}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
