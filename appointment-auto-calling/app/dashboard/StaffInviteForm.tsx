'use client';

import { FormEvent, useEffect, useState } from 'react';
import { MailPlus } from 'lucide-react';

type Doctor = { id: string; name: string; email: string | null };

export default function StaffInviteForm() {
  const [role, setRole] = useState<'doctor' | 'staff'>('doctor');
  const [email, setEmail] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/staff/invite', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load doctor records.');
        setDoctors(result.doctors || []);
        setDoctorId(result.doctors?.[0]?.id || '');
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Could not load doctor records.'))
      .finally(() => setIsLoading(false));
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSending(true);

    try {
      const response = await fetch('/api/staff/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role, doctorId: role === 'doctor' ? doctorId : undefined }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not send this invitation.');
      setMessage(result.message);
      setEmail('');
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : 'Could not send this invitation.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
          <MailPlus className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-sm font-bold text-slate-900">Invite a doctor or staff member</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Accounts receive access only after accepting the email invitation.
          </p>
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
      {message && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{message}</p>}

      <form onSubmit={handleSubmit} className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-xs font-bold text-slate-700">
          Account type
          <select
            value={role}
            onChange={(event) => setRole(event.target.value as 'doctor' | 'staff')}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium"
          >
            <option value="doctor">Doctor</option>
            <option value="staff">Clinic staff</option>
          </select>
        </label>
        <label className="space-y-1.5 text-xs font-bold text-slate-700">
          Email address
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"
            placeholder="name@clinic.com"
          />
        </label>
        {role === 'doctor' && (
          <label className="space-y-1.5 text-xs font-bold text-slate-700 sm:col-span-2">
            Link doctor record
            <select
              required
              disabled={isLoading || doctors.length === 0}
              value={doctorId}
              onChange={(event) => setDoctorId(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium disabled:opacity-60"
            >
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name}{doctor.email ? ` · ${doctor.email}` : ''}
                </option>
              ))}
            </select>
            <span className="block font-normal text-slate-500">The invitation email must match this doctor record.</span>
          </label>
        )}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={isSending || isLoading || (role === 'doctor' && !doctorId)}
            className="rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSending ? 'Sending invitation…' : 'Send invitation'}
          </button>
        </div>
      </form>
      <p className="mt-4 text-[11px] leading-5 text-slate-400">
        Requires the server-only <code>SUPABASE_SERVICE_KEY</code> environment variable. Never expose this key in browser code.
      </p>
    </section>
  );
}
