'use client';

import { useMemo } from 'react';
import {
  AlertTriangle,
  PhoneCall,
  Clock,
  Stethoscope,
  CheckCircle2,
  RotateCcw,
  Plus,
  Siren,
  FileText,
} from 'lucide-react';
import { Appointment, AppointmentStatus, CallLog } from './types';

interface EmergencyViewProps {
  appointments: Appointment[];
  calls: CallLog[];
  onUpdateStatus: (id: string, status: AppointmentStatus) => void;
  onSelectCall: (call: CallLog) => void;
  onOpenEmergencyBooking: () => void;
}

export default function EmergencyView({
  appointments,
  calls,
  onUpdateStatus,
  onSelectCall,
  onOpenEmergencyBooking,
}: EmergencyViewProps) {
  const emergencyAppointments = useMemo(() => {
    return appointments
      .filter(
        (a) =>
          a.isEmergency ||
          a.priority === 'Emergency' ||
          String(a.source || '').toLowerCase().includes('emergency') ||
          String(a.notes || '').includes('[EMERGENCY]')
      )
      .sort((a, b) => {
        const aDone = a.status === 'Completed' || a.status === 'Cancelled' ? 1 : 0;
        const bDone = b.status === 'Completed' || b.status === 'Cancelled' ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }, [appointments]);

  const emergencyCalls = useMemo(() => {
    return calls.filter(
      (c: any) =>
        c.emergency_flag ||
        c.emergency_detected ||
        c.outcome === 'emergency_redirect' ||
        c.outcome === 'emergency_escalated' ||
        /emergency|urgent|chest pain|bleeding|accident|critical|ఎమర్జెన్సీ|అర్జెంట్|ఛాతీ నొప్పి|రక్తస్రావం|ప్రమాదం/i.test(
          `${c.summary || ''} ${c.transcript || ''}`
        )
    );
  }, [calls]);

  const activeCount = emergencyAppointments.filter(
    (a) => a.status !== 'Completed' && a.status !== 'Cancelled'
  ).length;
  const resolvedCount = emergencyAppointments.filter((a) => a.status === 'Completed').length;

  return (
    <div className="space-y-6">
      {/* Top Emergency Alert Header */}
      <div className="bg-gradient-to-r from-rose-600 to-red-600 rounded-3xl p-6 text-white shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center">
            <Siren className="w-6 h-6 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black tracking-tight">Emergency Triage & AI Capture</h2>
              {activeCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-white text-rose-700 text-[11px] font-black uppercase">
                  {activeCount} Active
                </span>
              )}
            </div>
            <p className="text-xs text-rose-100 mt-0.5">
              Urgent bookings and emergency voice calls captured automatically from Bolna AI
            </p>
          </div>
        </div>

        <button
          onClick={onOpenEmergencyBooking}
          className="px-4 py-2.5 bg-white text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-black shadow-sm transition flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Log Emergency Case</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-rose-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-500">
              ACTIVE EMERGENCIES
            </span>
            <p className="text-2xl font-black text-slate-900 mt-1">{activeCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Awaiting doctor / triage</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              TRIAGED / RESOLVED
            </span>
            <p className="text-2xl font-black text-slate-900 mt-1">{resolvedCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Completed emergency cases</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              EMERGENCY AI CALLS
            </span>
            <p className="text-2xl font-black text-slate-900 mt-1">{emergencyCalls.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Flagged by Bolna Voice AI</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <PhoneCall className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Emergency Appointments List */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900">Emergency Bookings</h3>
            <p className="text-xs text-slate-400">
              Priority cases captured via Bolna Emergency AI or reception desk
            </p>
          </div>
          <span className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-xl border border-rose-200">
            {emergencyAppointments.length} Total
          </span>
        </div>

        {emergencyAppointments.length === 0 ? (
          <div className="p-10 text-center bg-slate-50/70 rounded-2xl border border-slate-100 space-y-2">
            <Siren className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No emergency bookings right now</p>
            <p className="text-xs text-slate-400">
              When a caller reports an emergency to Bolna AI, it will appear here immediately.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {emergencyAppointments.map((appt) => {
              const isCompleted = appt.status === 'Completed';
              return (
                <div
                  key={appt.id}
                  className={`p-4 rounded-2xl border transition flex flex-wrap items-center justify-between gap-4 ${
                    isCompleted
                      ? 'border-slate-200 bg-slate-50/50'
                      : 'border-rose-200 bg-rose-50/30 border-l-4 border-l-rose-600'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider">
                        EMERGENCY
                      </span>
                      <h4 className="font-extrabold text-slate-900 text-sm">{appt.patientName}</h4>
                      <span className="font-mono text-xs text-slate-500">+91 {appt.patientPhone}</span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-600 flex-wrap">
                      <span className="flex items-center gap-1 font-semibold">
                        <Stethoscope className="w-3.5 h-3.5 text-rose-600" />
                        {appt.doctorName}
                      </span>
                      <span className="flex items-center gap-1 font-mono font-bold text-slate-700">
                        <Clock className="w-3.5 h-3.5" />
                        {appt.date} · {appt.time}
                      </span>
                    </div>

                    <p className="text-xs text-rose-700 font-semibold">
                      Case: {appt.reason || appt.notes || 'Urgent medical attention'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-black uppercase ${
                        isCompleted
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {appt.status}
                    </span>

                    {isCompleted ? (
                      <button
                        onClick={() => onUpdateStatus(appt.id, 'Confirmed')}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Re-open</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => onUpdateStatus(appt.id, 'Completed')}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Triaged</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Emergency Voice Calls */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900">Emergency Voice Call Alerts</h3>
            <p className="text-xs text-slate-400">
              Calls where Bolna AI detected emergency symptoms or escalated the caller
            </p>
          </div>
        </div>

        {emergencyCalls.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">No emergency voice call alerts logged yet.</p>
        ) : (
          <div className="space-y-2.5">
            {emergencyCalls.map((call) => (
              <div
                key={call.id}
                className="p-3.5 rounded-2xl border border-amber-200/80 bg-amber-50/30 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800">
                      +91 {call.phone}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                      {call.outcome.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-1">
                    {call.summary || call.transcript || 'Emergency call detected'}
                  </p>
                </div>

                <button
                  onClick={() => onSelectCall(call)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>View Transcript</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
