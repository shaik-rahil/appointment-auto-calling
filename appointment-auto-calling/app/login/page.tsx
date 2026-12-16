'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, Stethoscope, UserRound } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

type LoginRole = 'patient' | 'doctor' | 'staff';

const roleDetails: Record<LoginRole, { title: string; description: string }> = {
  patient: {
    title: 'Patient access',
    description: 'Book appointments and review upcoming clinic visits.',
  },
  doctor: {
    title: 'Doctor access',
    description: 'Review your schedule and update appointment progress.',
  },
  staff: {
    title: 'Staff access',
    description: 'Manage appointments, doctors, and clinic operations.',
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
    <main className="flex min-h-screen items-center justify-center bg-[#f3f5f2] px-4 py-10 sm:px-6">
      <section className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#dfe5df] bg-white shadow-[0_12px_40px_rgba(27,45,35,0.08)] md:grid-cols-[0.9fr_1.1fr]">
        <aside className="hidden flex-col border-r border-[#e4e9e4] bg-[#f7f9f6] p-10 md:flex">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#315c4d] text-sm font-bold text-white">
              M
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">MedPulse</span>
          </div>
          <div className="my-auto py-16">
            <p className="text-sm font-semibold text-[#315c4d]">{roleDetails[role].title}</p>
            <h1 className="mt-3 max-w-xs text-3xl font-semibold leading-tight tracking-tight text-slate-900">
              {roleDetails[role].description}
            </h1>
          </div>
          <div className="space-y-3 border-t border-[#e1e7e1] pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Clinic portal</p>
            <p className="text-sm leading-6 text-slate-600">
              Secure sign-in for patients, doctors, and clinic staff.
            </p>
          </div>
        </aside>

        <div className="p-6 sm:p-10 md:p-12">
          <div className="mb-8 flex items-center gap-3 md:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#315c4d] text-sm font-bold text-white">
              M
            </span>
            <span className="text-lg font-bold text-slate-900">MedPulse</span>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#315c4d]">Clinic portal</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Sign in</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Select your account type. Access is determined by the clinic-assigned account role.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-3 gap-1 rounded-xl border border-[#e1e7e1] bg-[#f7f9f6] p-1">
            {roleOptions.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setRole(id)}
                aria-pressed={role === id}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-medium transition sm:flex-row sm:gap-2 sm:text-sm ${
                  role === id
                    ? 'bg-white text-[#315c4d] shadow-sm ring-1 ring-[#e1e7e1]'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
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
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              Email address
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-[#527a6a] focus:ring-2 focus:ring-[#dce9df]"
                placeholder="you@example.com"
              />
            </label>
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-[#527a6a] focus:ring-2 focus:ring-[#dce9df]"
                placeholder="Enter your password"
              />
            </label>
            <div className="text-right">
              <Link href="/reset-password" className="text-sm font-medium text-[#315c4d] hover:underline">
                Forgot password?
              </Link>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-[#315c4d] px-4 py-3 font-semibold text-white transition hover:bg-[#25483c] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in…' : 'Sign in securely'}
            </button>
          </form>

          {role === 'patient' ? (
            <p className="mt-6 text-center text-sm text-slate-600">
              New to MedPulse?{' '}
              <Link href="/register" className="font-semibold text-[#315c4d] hover:underline">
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
