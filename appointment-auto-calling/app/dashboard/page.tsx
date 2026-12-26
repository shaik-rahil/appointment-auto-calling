'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  Menu, 
  Calendar as CalendarIcon, 
  Plus, 
  Stethoscope, 
  CheckCircle2, 
  AlertCircle, 
  Info,
  Clock,
  Search,
  Bell,
  User,
  PhoneCall,
  Siren,
  Edit,
  X
} from 'lucide-react';
import { ActiveModule, Doctor, Appointment, AppointmentStatus, DoctorStatus, CallLog, AdminPortalSettings } from './types';
import { getTodayDateStr, formatDisplayDate } from '@/lib/dateUtils';

import Sidebar from './Sidebar';
import DashboardOverview from './DashboardOverview';
import DoctorManagement from './DoctorManagement';
import AppointmentManagement from './AppointmentManagement';
import PatientsView from './PatientsView';
import ReportsView from './ReportsView';
import SettingsView from './SettingsView';
import BookingModal from './BookingModal';
import VoiceCallsView from './VoiceCallsView';
import CallDetailModal from './CallDetailModal';
import EmergencyView from './EmergencyView';
import SignOutButton from './SignOutButton';

interface Toast {
  id: string;
  type: 'success' | 'info' | 'warning';
  title: string;
  message: string;
}

export default function DashboardPage() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Doctors & Appointments State
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [selectedCall, setSelectedCall] = useState<CallLog | null>(null);
  const [isCallDetailOpen, setIsCallDetailOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [dataError, setDataError] = useState('');
  const [currentAdminEmail, setCurrentAdminEmail] = useState('');

  // Global Booking Modal
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  // Notifications & Editable Admin Portal State
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [isAdminEditOpen, setIsAdminEditOpen] = useState(false);
  const [adminSettings, setAdminSettings] = useState<AdminPortalSettings>({
    clinicName: 'MedPulse Clinic',
    portalSubtitle: 'Clinic staff workspace',
    adminName: 'Clinic administrator',
    adminRole: 'Staff',
    contactPhone: '',
    address: '',
  });
  const [adminDraft, setAdminDraft] = useState<AdminPortalSettings>(adminSettings);

  // Global search input in topbar
  const [topSearch, setTopSearch] = useState('');

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);

  const todayStr = getTodayDateStr();

  const showToast = (title: string, message: string, type: Toast['type'] = 'success') => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    const newToast: Toast = { id, title, message, type };
    setToasts((prev) => [newToast, ...prev.slice(0, 3)]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Load the staff workspace from the authenticated clinic APIs.
  const syncServerData = useCallback(async () => {
    try {
      const [callsResponse, appointmentsResponse, doctorsResponse, sessionResponse] = await Promise.all([
        fetch('/api/calls', { cache: 'no-store' }),
        fetch('/api/appointments', { cache: 'no-store' }),
        fetch('/api/staff/doctors', { cache: 'no-store' }),
        fetch('/api/auth/session', { cache: 'no-store' }),
      ]);
      const [callsResult, appointmentsResult, doctorsResult, sessionResult] = await Promise.all([
        callsResponse.json(),
        appointmentsResponse.json(),
        doctorsResponse.json(),
        sessionResponse.json(),
      ]);
      const failedResponse = [
        [callsResponse, callsResult],
        [appointmentsResponse, appointmentsResult],
        [doctorsResponse, doctorsResult],
        [sessionResponse, sessionResult],
      ].find(([response]) => !(response as Response).ok);
      if (failedResponse) {
        const [response, result] = failedResponse as [Response, { error?: string }];
        throw new Error(result.error || `Clinic data request failed (${response.status}).`);
      }

      setCallLogs(Array.isArray(callsResult.calls) ? callsResult.calls : []);
      setAppointments(Array.isArray(appointmentsResult.appointments) ? appointmentsResult.appointments : []);
      setDoctors(Array.isArray(doctorsResult.doctors) ? doctorsResult.doctors : []);
      setCurrentAdminEmail(sessionResult.email || '');
      setDataError('');
    } catch (error) {
      console.error('Unable to load clinic workspace:', error);
      setDataError(error instanceof Error ? error.message : 'Could not load clinic records. Try again.');
    }
  }, []);

  // Restore non-clinical display preferences, then poll for clinic records.
  useEffect(() => {
    let isMounted = true;
    try {
      const savedAdmin = localStorage.getItem('medpulse_admin_settings');
      if (savedAdmin) {
        const parsed = JSON.parse(savedAdmin);
        setAdminSettings((prev) => ({ ...prev, ...parsed }));
      }
    } catch (error) {
      console.error('Unable to restore clinic display preferences:', error);
    }

    fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (response) => response.ok ? response.json() : null)
      .then((session) => {
        if (isMounted && session?.email) setCurrentAdminEmail(session.email);
      })
      .catch((error) => console.error('Unable to load staff account details:', error));

    void syncServerData().finally(() => {
      if (isMounted) setIsLoaded(true);
    });
    const timer = setInterval(() => void syncServerData(), 30000);

    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [syncServerData]);

  // Doctors Handlers
  const handleUpdateDoctor = async (updated: Doctor) => {
    try {
      const response = await fetch('/api/staff/doctors', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update this doctor.');
      setDoctors((prev) => prev.map((doctor) => doctor.id === updated.id ? result.doctor : doctor));
      showToast('Doctor Updated', `${updated.name} has been updated.`);
    } catch (error) {
      showToast('Doctor Update Failed', error instanceof Error ? error.message : 'Could not update this doctor.', 'warning');
    }
  };

  const handleUpdateDoctorStatus = async (id: string, status: DoctorStatus) => {
    const doctor = doctors.find((item) => item.id === id);
    if (!doctor) return;
    await handleUpdateDoctor({ ...doctor, status });
  };

  const handleAddDoctor = async (newDoc: Doctor) => {
    try {
      const response = await fetch('/api/staff/doctors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDoc),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not add this doctor.');
      setDoctors((prev) => [result.doctor, ...prev]);
      showToast('Doctor Registered', `${newDoc.name} was added to the clinic registry.`);
    } catch (error) {
      showToast('Doctor Registration Failed', error instanceof Error ? error.message : 'Could not add this doctor.', 'warning');
    }
  };

  const handleDeleteDoctor = async (id: string) => {
    try {
      const response = await fetch(`/api/staff/doctors?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not remove this doctor.');
      setDoctors((prev) => prev.filter((doctor) => doctor.id !== id));
      showToast('Doctor Removed', 'Doctor record removed from the clinic registry.', 'info');
    } catch (error) {
      showToast('Doctor Removal Failed', error instanceof Error ? error.message : 'Could not remove this doctor.', 'warning');
    }
  };

  // Appointments Handlers
  const handleSaveAppointment = async (appt: Appointment) => {
    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appt),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save this appointment.');
      setAppointments((previous) => [result.appointment, ...previous]);
      showToast('Appointment Booked', `Appointment for ${appt.patientName} was saved.`);
    } catch (error) {
      showToast('Appointment Not Saved', error instanceof Error ? error.message : 'Could not save this appointment.', 'warning');
    }
  };

  const handleUpdateApptStatus = async (id: string, status: AppointmentStatus) => {
    try {
      const response = await fetch('/api/appointments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update this appointment.');
      setAppointments((previous) => previous.map((appointment) =>
        appointment.id === id ? { ...appointment, status } : appointment
      ));
      showToast('Status Updated', 'Appointment status saved.');
    } catch (error) {
      showToast('Appointment Update Failed', error instanceof Error ? error.message : 'Could not update this appointment.', 'warning');
    }
  };

  const handleDeleteAppointment = (id: string) => {
    void handleUpdateApptStatus(id, 'Cancelled');
  };

  const handleBookForPatient = () => {
    setIsBookingModalOpen(true);
  };

  const handleSelectCall = (call: CallLog) => {
    setSelectedCall(call);
    setIsCallDetailOpen(true);
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-slate-500 text-xs font-bold">
        Loading MedPulse Clinic Portal...
      </div>
    );
  }

  const todayCount = appointments.filter((a) => a.date === todayStr && a.status !== 'Cancelled').length;
  const availableDocsCount = doctors.filter((d) => d.status === 'Available').length;
  const activeEmergenciesCount = appointments.filter(
    (a) =>
      (a.isEmergency ||
        a.priority === 'Emergency' ||
        String(a.source || '').toLowerCase().includes('emergency') ||
        String(a.notes || '').includes('[EMERGENCY]')) &&
      a.status !== 'Completed' &&
      a.status !== 'Cancelled'
  ).length;

  const handleUpdateAdminSettings = (next: AdminPortalSettings) => {
    setAdminSettings(next);
    try {
      localStorage.setItem('medpulse_admin_settings', JSON.stringify(next));
    } catch (error) {
      console.error('Unable to save clinic display preferences:', error);
      showToast('Preferences Not Saved', 'Could not save the portal settings on this device.', 'warning');
      return;
    }
    showToast('Portal Updated', `${next.clinicName} · ${next.adminName} saved.`);
  };

  const adminInitials = (currentAdminEmail || adminSettings.adminName)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'AD';

  const notifications = [
    ...appointments
      .filter(
        (a) =>
          (a.isEmergency ||
            a.priority === 'Emergency' ||
            String(a.source || '').toLowerCase().includes('emergency') ||
            String(a.notes || '').includes('[EMERGENCY]')) &&
          a.status !== 'Completed' &&
          a.status !== 'Cancelled'
      )
      .map((a) => ({
        id: `em_${a.id}`,
        type: 'emergency' as const,
        title: `Emergency: ${a.patientName}`,
        subtitle: `${a.doctorName} · ${a.date} ${a.time}`,
        target: 'emergency' as ActiveModule,
      })),
    ...appointments
      .filter((a) => a.status !== 'Cancelled')
      .slice(0, 5)
      .map((a) => ({
        id: `appt_${a.id}`,
        type: 'appointment' as const,
        title: `Appointment: ${a.patientName}`,
        subtitle: `${a.doctorName} · ${a.date} ${a.time}`,
        target: 'appointments' as ActiveModule,
      })),
    ...callLogs.slice(0, 3).map((c) => ({
      id: `call_${c.id}`,
      type: 'call' as const,
      title: `Voice Call: +91 ${c.phone}`,
      subtitle: c.summary || c.outcome.replace('_', ' '),
      target: 'calls' as ActiveModule,
    })),
  ];

  const unreadCount = notifications.filter((n) => !readNotificationIds.includes(n.id)).length;

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 flex font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Toast Feedback Banners */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto p-4 rounded-2xl shadow-xl border backdrop-blur-md flex items-start gap-3 transition-all transform animate-in slide-in-from-bottom-3 duration-300 ${
              t.type === 'warning'
                ? 'bg-rose-950/90 text-white border-rose-800'
                : t.type === 'info'
                ? 'bg-slate-900/90 text-white border-slate-700'
                : 'bg-emerald-950/90 text-white border-emerald-800'
            }`}
          >
            <div className="p-1.5 rounded-xl bg-white/10 mt-0.5">
              {t.type === 'warning' ? (
                <AlertCircle className="w-4 h-4 text-rose-300" />
              ) : t.type === 'info' ? (
                <Info className="w-4 h-4 text-blue-300" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              )}
            </div>
            <div className="flex-1">
              <h5 className="text-xs font-bold">{t.title}</h5>
              <p className="text-[11px] text-white/80 mt-0.5 leading-snug">{t.message}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Sidebar Navigation */}
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        todayAppointmentsCount={todayCount}
        availableDoctorsCount={availableDocsCount}
        activeEmergenciesCount={activeEmergenciesCount}
        clinicName={adminSettings.clinicName}
        portalSubtitle={adminSettings.portalSubtitle}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Navbar */}
        <header className="bg-white border-b border-slate-200/90 sticky top-0 z-30 px-6 py-3 flex items-center justify-between gap-4 shadow-2xs">
          {/* Mobile hamburger */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Search bar */}
          <div className="flex-1 max-w-md relative hidden sm:block">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search doctors, patients, appointments, phone numbers..."
              value={topSearch}
              onChange={(e) => setTopSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50/70 border border-slate-200/80 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>

          {/* Right Header Status, Date, Notification, User Profile */}
          <div className="flex items-center gap-3 sm:gap-4 ml-auto">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-xl">
              <CalendarIcon className="w-3.5 h-3.5 text-blue-600" />
              <span>Today, {formatDisplayDate()}</span>
            </div>

            {/* Notification Bell + Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationsOpen((prev) => !prev)}
                className="relative p-2 rounded-xl border border-slate-200/80 hover:bg-slate-50 text-slate-600 transition"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900">
                      Notifications ({unreadCount} unread)
                    </span>
                    {notifications.length > 0 && (
                      <button
                        onClick={() => setReadNotificationIds(notifications.map((n) => n.id))}
                        className="text-[11px] font-bold text-blue-600 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => {
                        const isUnread = !readNotificationIds.includes(n.id);
                        return (
                          <button
                            key={n.id}
                            onClick={() => {
                              setReadNotificationIds((prev) =>
                                prev.includes(n.id) ? prev : [...prev, n.id]
                              );
                              setActiveModule(n.target);
                              setIsNotificationsOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition flex items-start gap-2.5 ${
                              isUnread ? 'bg-blue-50/30' : ''
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                n.type === 'emergency'
                                  ? 'bg-rose-600 animate-pulse'
                                  : n.type === 'call'
                                  ? 'bg-amber-500'
                                  : 'bg-blue-600'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-900 truncate">{n.title}</p>
                              <p className="text-[11px] text-slate-500 truncate">{n.subtitle}</p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Signed-in staff account */}
            <button
              onClick={() => {
                setAdminDraft(adminSettings);
                setIsAdminEditOpen(true);
              }}
              className="flex items-center gap-2.5 pl-2 pr-2 py-1 border-l border-slate-200 hover:bg-slate-50 rounded-xl transition"
              title="Edit clinic display settings"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-600 to-amber-700 text-white font-bold flex items-center justify-center text-xs shadow-2xs">
                {adminInitials}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-xs font-extrabold text-slate-900 leading-tight flex items-center gap-1">
                  <span>{currentAdminEmail || 'Clinic staff'}</span>
                  <Edit className="w-3 h-3 text-slate-400" />
                </p>
                <p className="text-[10px] text-slate-400 font-medium">Clinic staff</p>
              </div>
            </button>
            <SignOutButton />
          </div>
        </header>

        {/* Dynamic Module Body */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          {dataError && (
            <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <span>{dataError}</span>
              <button
                type="button"
                onClick={() => void syncServerData()}
                className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          )}
          {activeModule === 'dashboard' && (
            <DashboardOverview
              doctors={doctors}
              appointments={appointments}
              onNavigate={setActiveModule}
              onOpenBookingModal={() => setIsBookingModalOpen(true)}
              onOpenAddDoctorModal={() => setActiveModule('doctors')}
              onUpdateDoctorStatus={handleUpdateDoctorStatus}
            />
          )}

          {activeModule === 'emergency' && (
            <EmergencyView
              appointments={appointments}
              calls={callLogs}
              onUpdateStatus={handleUpdateApptStatus}
              onSelectCall={handleSelectCall}
              onOpenEmergencyBooking={() => setIsBookingModalOpen(true)}
            />
          )}

          {activeModule === 'appointments' && (
            <AppointmentManagement
              doctors={doctors}
              appointments={appointments}
              onSaveAppointment={handleSaveAppointment}
              onUpdateStatus={handleUpdateApptStatus}
              onDeleteAppointment={handleDeleteAppointment}
            />
          )}

          {activeModule === 'calls' && (
            <VoiceCallsView
              calls={callLogs}
              onSelectCall={handleSelectCall}
              onRefresh={syncServerData}
            />
          )}

          {activeModule === 'doctors' && (
            <DoctorManagement
              doctors={doctors}
              onUpdateDoctor={handleUpdateDoctor}
              onAddDoctor={handleAddDoctor}
              onDeleteDoctor={handleDeleteDoctor}
            />
          )}

          {activeModule === 'patients' && (
            <PatientsView
              appointments={appointments}
              doctors={doctors}
              onBookForPatient={handleBookForPatient}
            />
          )}

          {activeModule === 'reports' && (
            <ReportsView
              doctors={doctors}
              appointments={appointments}
            />
          )}

          {activeModule === 'settings' && (
            <SettingsView
              adminSettings={adminSettings}
              onUpdateAdminSettings={handleUpdateAdminSettings}
            />
          )}
        </main>
      </div>

      {/* Global Booking Modal */}
      <BookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        doctors={doctors}
        appointments={appointments}
        onSaveAppointment={handleSaveAppointment}
        initialDate={todayStr}
      />

      {/* Full Voice Call Transcript Modal */}
      <CallDetailModal
        isOpen={isCallDetailOpen}
        onClose={() => setIsCallDetailOpen(false)}
        call={selectedCall}
        onQuickBook={(phone) => {
          setIsCallDetailOpen(false);
          setIsBookingModalOpen(true);
        }}
      />

      {/* Edit Admin & Portal Modal */}
      {isAdminEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-100 shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Edit Admin &amp; Portal Details</h3>
              <button
                onClick={() => setIsAdminEditOpen(false)}
                className="p-1 rounded-lg hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUpdateAdminSettings(adminDraft);
                setIsAdminEditOpen(false);
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Hospital / Clinic Name
                </label>
                <input
                  type="text"
                  value={adminDraft.clinicName}
                  onChange={(e) => setAdminDraft({ ...adminDraft, clinicName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Portal Subtitle
                </label>
                <input
                  type="text"
                  value={adminDraft.portalSubtitle}
                  onChange={(e) => setAdminDraft({ ...adminDraft, portalSubtitle: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Admin Name
                  </label>
                  <input
                    type="text"
                    value={adminDraft.adminName}
                    onChange={(e) => setAdminDraft({ ...adminDraft, adminName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Role
                  </label>
                  <input
                    type="text"
                    value={adminDraft.adminRole}
                    onChange={(e) => setAdminDraft({ ...adminDraft, adminRole: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdminEditOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
