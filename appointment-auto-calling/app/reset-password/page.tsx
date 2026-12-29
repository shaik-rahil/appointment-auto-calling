'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { getAuthCallbackUrl } from '@/lib/authRedirect';
import { getAuthErrorMessage } from '@/lib/authError';
import { createClient } from '@/utils/supabase/client';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setError('');
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: getAuthCallbackUrl('/update-password', window.location.origin),
      });

      if (resetError) {
        setError(getAuthErrorMessage(resetError, 'Could not send the reset link. Please try again.'));
      } else {
        setMessage('If an account exists for that email, a password reset link has been sent.');
      }
    } catch (resetFailure) {
      setError(getAuthErrorMessage(resetFailure, 'Could not send the reset link. Check your connection and try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f5f2] p-6">
      <section className="w-full max-w-md rounded-2xl border border-[#dfe5df] bg-white p-8 shadow-[0_12px_40px_rgba(27,45,35,0.08)]">
        <p className="text-sm font-medium text-[#527a6a]">MedPulse account</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Reset your password</h1>
        <p className="mt-2 text-sm text-slate-500">We’ll email you a secure password reset link.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 font-normal outline-none focus:border-[#527a6a] focus:ring-2 focus:ring-[#dce9df]"
            />
          </label>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-[#315c4d] px-4 py-3 font-semibold text-white hover:bg-[#25483c] disabled:opacity-60"
          >
            {isSubmitting ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
        <Link href="/login" className="mt-5 inline-block text-sm font-medium text-[#315c4d] hover:underline">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}
