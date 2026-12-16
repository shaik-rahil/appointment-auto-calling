'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

export default function SignOutButton() {
  const [error, setError] = useState('');

  const handleSignOut = async () => {
    setError('');
    const supabase = createClient();
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    window.location.assign('/login');
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleSignOut}
        aria-label="Sign out"
        title="Sign out"
        className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
      >
        <LogOut className="h-4 w-4" />
      </button>
      {error && (
        <span role="alert" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-lg bg-rose-50 p-2 text-xs text-rose-700 shadow">
          {error}
        </span>
      )}
    </div>
  );
}
