'use client';

import { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Plus,
  Search,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { getTodayDateStr } from '@/lib/dateUtils';
import { ActiveModule, Appointment, Doctor, DoctorStatus } from './types';

interface DashboardOverviewProps {
  doctors: Doctor[];
  appointments: Appointment[];
  onNavigate: (module: ActiveModule) => void;
  onOpenBookingModal: () => void;
  onOpenAddDoctorModal: () => void;
  onUpdateDoctorStatus: (id: string, status: DoctorStatus) => void;
}

type ScheduleFilter = 'all' | 'scheduled' | 'completed' | 'cancelled';

const filters: { id: ScheduleFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

function getTomorrowDate(today: string) {
  const [year, month, day] = today.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

function appointmentStatus(appointment: Appointment) {
  return appointment.status.toLowerCase();
}

function statusClasses(status: string) {
  if (status === 'cancelled') return 'bg-slate-100 text-slate-600';
  if (status === 'completed') return 'bg-emerald-50 text-emerald-800';
  if (status === 'confirmed' || status === 'arrived') return 'bg-blue-50 text-blue-800';
  return 'bg-amber-50 text-amber-800';
}

export default function DashboardOverview({
  doctors,
  appointments,
  onNavigate,
  onOpenBookingModal,
  onOpenAddDoctorModal,
  onUpdateDoctorStatus,
}: DashboardOverviewProps) {
  const [filter, setFilter] = useState<ScheduleFilter>('all');
  const [search, setSearch] = useState('');
  const today = getTodayDateStr();
  const tomorrow = getTomorrowDate(today);

  const availableDoctors = doctors.filter((doctor) => doctor.status === 'Available').length;
  const todayAppointments = appointments.filter((appointment) => appointment.date === today);
  const tomorrowAppointments = appointments.filter((appointment) =>
    appointment.date === tomorrow && appointmentStatus(appointment) !== 'cancelled'
  );
  const scheduledToday = todayAppointments.filter((appointment) =>
    !['cancelled', 'completed'].includes(appointmentStatus(appointment))
  ).length;

  const visibleAppointments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return todayAppointments.filter((appointment) => {
      const status = appointmentStatus(appointment);
      if (filter === 'scheduled' && !['scheduled', 'confirmed', 'arrived'].includes(status)) return false;
      if (filter !== 'all' && filter !== 'scheduled' && status !== filter) return false;
      if (!query) return true;
      const patient = appointment.patientName || appointment.patient_name || '';
      const phone = appointment.patientPhone || appointment.phone || '';
      const doctor = appointment.doctorName || appointment.doctors?.name || '';
      return `${patient} ${phone} ${doctor}`.toLowerCase().includes(query);
    });
  }, [filter, search, todayAppointments]);

  const counts = {
    all: todayAppointments.length,
    scheduled: todayAppointments.filter((appointment) =>
      ['scheduled', 'confirmed', 'arrived'].includes(appointmentStatus(appointment))
    ).length,
    completed: todayAppointments.filter((appointment) => appointmentStatus(appointment) === 'completed').length,
    cancelled: todayAppointments.filter((appointment) => appointmentStatus(appointment) === 'cancelled').length,
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#dfe5df] pb-5">
        <div>
          <p className="text-sm font-medium text-[#527a6a]">Staff workspace</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Clinic overview</h1>
          <p className="mt-1 text-sm text-slate-600">Appointments and doctor availability from clinic records.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenBookingModal}
            className="inline-flex items-center gap-2 rounded-lg bg-[#315c4d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#25483c]"
          >
            <Plus className="h-4 w-4" />
            Book appointment
          </button>
          <button
            type="button"
            onClick={onOpenAddDoctorModal}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Stethoscope className="h-4 w-4" />
            Add doctor
          </button>
          <button
            type="button"
            onClick={() => onNavigate('emergency')}
            className="rounded-lg border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
          >
            Emergency
          </button>
        </div>
      </header>

      <section aria-label="Clinic summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Doctors', value: doctors.length, detail: 'In clinic records', icon: Stethoscope },
          { label: 'Available now', value: availableDoctors, detail: `Of ${doctors.length} doctors`, icon: CheckCircle2 },
          { label: "Today's appointments", value: scheduledToday, detail: `${todayAppointments.length} total today`, icon: CalendarDays },
          { label: 'Tomorrow', value: tomorrowAppointments.length, detail: 'Scheduled appointments', icon: Clock3 },
        ].map(({ label, value, detail, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-[#dfe5df] bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-600">{label}</p>
              <Icon className="h-4 w-4 text-[#527a6a]" aria-hidden="true" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{detail}</p>
          </div>
        ))}
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
        <section className="rounded-xl border border-[#dfe5df] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
            <div>
              <h2 className="font-semibold text-slate-950">Today's appointments</h2>
              <p className="mt-1 text-sm text-slate-500">The schedule is loaded from the clinic database.</p>
            </div>
            <label className="relative w-full sm:max-w-xs">
              <span className="sr-only">Search today's appointments</span>
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search patient or doctor"
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#527a6a] focus:ring-2 focus:ring-[#dce9df]"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-3">
            {filters.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  filter === id
                    ? 'bg-[#edf3ee] text-[#315c4d]'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label} ({counts[id]})
              </button>
            ))}
          </div>

          <div className="divide-y divide-slate-100">
            {visibleAppointments.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <CalendarDays className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-slate-800">
                  {todayAppointments.length === 0 ? 'No appointments scheduled today' : 'No matching appointments'}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {todayAppointments.length === 0 ? 'New bookings will appear here.' : 'Try a different search or status filter.'}
                </p>
              </div>
            ) : visibleAppointments.map((appointment) => {
              const patient = appointment.patientName || appointment.patient_name || 'Patient';
              const phone = appointment.patientPhone || appointment.phone || '';
              const doctor = appointment.doctorName || appointment.doctors?.name || 'Unassigned doctor';
              const status = appointmentStatus(appointment);
              return (
                <article key={appointment.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3ee] text-[#315c4d]">
                      <UserRound className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{patient}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {phone || 'No phone number'} · {doctor}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-600">{appointment.time}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusClasses(status)}`}>
                      {status}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Showing {visibleAppointments.length} of {todayAppointments.length} appointments today
          </div>
        </section>

        <section className="rounded-xl border border-[#dfe5df] bg-white">
          <div className="border-b border-slate-100 p-5">
            <h2 className="font-semibold text-slate-950">Doctor availability</h2>
            <p className="mt-1 text-sm text-slate-500">Status changes are saved to clinic records.</p>
          </div>
          {doctors.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <Stethoscope className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-800">No doctors in the clinic records</p>
              <button type="button" onClick={onOpenAddDoctorModal} className="mt-3 text-sm font-semibold text-[#315c4d] hover:underline">
                Add a doctor
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {doctors.slice(0, 6).map((doctor) => (
                <article key={doctor.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{doctor.name}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {doctor.specialization}{doctor.room ? ` · ${doctor.room}` : ''}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                      doctor.status === 'Available'
                        ? 'bg-emerald-50 text-emerald-800'
                        : doctor.status === 'On Leave'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                    }`}>
                      {doctor.status}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {([
                      ['Available', 'Available'],
                      ['On Leave', 'On leave'],
                      ['Not Available', 'Unavailable'],
                    ] as const).map(([status, label]) => (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={doctor.status === status}
                        onClick={() => onUpdateDoctorStatus(doctor.id, status)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                          doctor.status === status
                            ? 'border-[#9db6a6] bg-[#edf3ee] text-[#315c4d]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
          {doctors.length > 6 && (
            <div className="border-t border-slate-100 p-4">
              <button type="button" onClick={() => onNavigate('doctors')} className="text-sm font-semibold text-[#315c4d] hover:underline">
                View all {doctors.length} doctors
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
