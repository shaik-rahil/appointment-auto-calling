'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getAuthCallbackUrl } from '@/lib/authRedirect';
import { getAuthErrorMessage } from '@/lib/authError';
import { createClient } from '@/utils/supabase/client';

export default function PatientRegistrationPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim(), phone: phone.trim() },
          emailRedirectTo: getAuthCallbackUrl('/patient', window.location.origin),
        },
      });

      if (signUpError) {
        setError(getAuthErrorMessage(signUpError, 'Could not create your account. Please try again.'));
        return;
      }

      if (data.session) {
        router.replace('/patient');
        router.refresh();
        return;
      }

      setMessage('Supabase did not start a session. To let new users sign in without email confirmation, turn off “Confirm email” in the Supabase Email provider settings. If this email is already registered, go to sign in instead.');
    } catch (signUpFailure) {
      setError(getAuthErrorMessage(signUpFailure, 'Could not create your account. Check your connection and try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f5f2] px-4 py-10">
      <section className="w-full max-w-lg rounded-2xl border border-[#dfe5df] bg-white p-7 shadow-[0_12px_40px_rgba(27,45,35,0.08)] sm:p-10">
        <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#315c4d]">
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
        <div className="mt-7 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#315c4d] text-sm font-bold text-white">
            M
          </span>
          <div>
            <p className="text-sm font-medium text-[#527a6a]">Patient portal</p>
            <h1 className="text-2xl font-semibold text-slate-950">Create your account</h1>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Your account is patient-only. Doctor and clinic staff access is assigned by the clinic.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          {message && (
            <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              {message}{' '}
              <Link href="/login" className="font-bold underline">Go to sign in</Link>
            </div>
          )}
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            Full name
            <input
              required
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 font-normal outline-none focus:border-[#527a6a] focus:ring-2 focus:ring-[#dce9df]"
            />
          </label>
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            Phone number
            <input
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 font-normal outline-none focus:border-[#527a6a] focus:ring-2 focus:ring-[#dce9df]"
            />
          </label>
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            Email address
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 font-normal outline-none focus:border-[#527a6a] focus:ring-2 focus:ring-[#dce9df]"
            />
          </label>
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 font-normal outline-none focus:border-[#527a6a] focus:ring-2 focus:ring-[#dce9df]"
            />
          </label>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-[#315c4d] px-4 py-3 font-semibold text-white transition hover:bg-[#25483c] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Creating account…' : 'Create patient account'}
          </button>
        </form>
      </section>
    </main>
  );
}
