'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Activity, Building2, Stethoscope, UserRound } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

type LoginRole = 'patient' | 'doctor' | 'staff';

const roleDetails: Record<LoginRole, { title: string; description: string }> = {
  patient: {
    title: 'Your care, all in one place',
    description: 'Book visits with our care team and keep track of your appointments.',
  },
  doctor: {
    title: 'Your clinical workspace',
    description: 'Review your assigned appointments and update their progress.',
  },
  staff: {
    title: 'Clinic operations',
    description: 'Manage appointments, doctors, and day-to-day clinic activity.',
  },
};

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<LoginRole>('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('error')) {
      setError('That sign-in link could not be verified. Please try again or request a new link.');
    }
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setIsSubmitting(false);
      return;
    }

    router.replace('/');
    router.refresh();
  };

  const roleOptions: { id: LoginRole; label: string; icon: typeof UserRound }[] = [
    { id: 'patient', label: 'Patient', icon: UserRound },
    { id: 'doctor', label: 'Doctor', icon: Stethoscope },
    { id: 'staff', label: 'Clinic staff', icon: Building2 },
  ];

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 sm:px-6">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-black/20 md:grid-cols-[1fr_1.05fr]">
        <aside className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-950 p-10 text-white md:flex">
          <div className="absolute -right-20 top-28 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -right-8 top-40 h-48 w-48 rounded-full border border-white/10" />
          <div className="relative">
            <div className="mb-12 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                <Activity className="h-6 w-6" />
              </span>
              <span className="text-xl font-bold tracking-tight">MedPulse</span>
            </div>
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-blue-200">
              Better care starts here
            </p>
            <h1 className="max-w-sm text-4xl font-bold leading-tight">
              {roleDetails[role].title}
            </h1>
            <p className="mt-5 max-w-sm leading-7 text-blue-100">{roleDetails[role].description}</p>
          </div>
          <div className="relative rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
            <p className="text-sm leading-6 text-blue-50">
              Secure access for patients, doctors, and the clinic team.
            </p>
            <p className="mt-3 text-xs font-medium text-blue-200">Private. Connected. Care-focused.</p>
          </div>
        </aside>

        <div className="p-6 sm:p-10 md:p-12">
          <div className="mb-8 flex items-center gap-3 md:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white">
              <Activity className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold text-slate-900">MedPulse</span>
          </div>

          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-700">Welcome back</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Sign in to continue</h2>
            <p className="mt-2 text-sm text-slate-500">
              Choose a portal view. Your account permissions are assigned by the clinic.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
            {roleOptions.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setRole(id)}
                aria-pressed={role === id}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-semibold transition sm:flex-row sm:gap-2 sm:text-sm ${
                  role === id
                    ? 'bg-white text-blue-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Email address
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                placeholder="you@example.com"
              />
            </label>
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                placeholder="Enter your password"
              />
            </label>
            <div className="text-right">
              <Link href="/reset-password" className="text-sm font-semibold text-blue-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-blue-700 px-4 py-3.5 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in…' : 'Sign in securely'}
            </button>
          </form>

          {role === 'patient' ? (
            <p className="mt-6 text-center text-sm text-slate-600">
              New to MedPulse?{' '}
              <Link href="/register" className="font-bold text-blue-700 hover:underline">
                Create a patient account
              </Link>
            </p>
          ) : (
            <p className="mt-6 text-center text-xs leading-5 text-slate-500">
              Doctor and staff accounts are provided by the clinic administrator.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
