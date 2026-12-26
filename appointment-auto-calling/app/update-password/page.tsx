'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAuthErrorMessage } from '@/lib/authError';
import { createClient } from '@/utils/supabase/client';

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });

      if (updateError) {
        setError(getAuthErrorMessage(updateError, 'Could not update your password. Please try again.'));
        return;
      }

      router.replace('/');
      router.refresh();
    } catch (updateFailure) {
      setError(getAuthErrorMessage(updateFailure, 'Could not update your password. Check your connection and try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f5f2] p-6">
      <section className="w-full max-w-md rounded-2xl border border-[#dfe5df] bg-white p-8 shadow-[0_12px_40px_rgba(27,45,35,0.08)]">
        <p className="text-sm font-medium text-[#527a6a]">MedPulse account</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Choose a new password</h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          <label className="block space-y-2 text-sm font-medium text-slate-700">
            New password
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
            className="w-full rounded-lg bg-[#315c4d] px-4 py-3 font-semibold text-white hover:bg-[#25483c] disabled:opacity-60"
          >
            {isSubmitting ? 'Updating…' : 'Update password'}
          </button>
        </form>
        <Link href="/login" className="mt-5 inline-block text-sm font-medium text-[#315c4d] hover:underline">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}
