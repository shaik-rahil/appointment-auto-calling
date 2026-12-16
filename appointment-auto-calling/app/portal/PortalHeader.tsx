'use client';

import Link from 'next/link';
import { Activity } from 'lucide-react';
import SignOutButton from '@/app/dashboard/SignOutButton';

export default function PortalHeader({
  role,
  email,
}: {
  role: 'Doctor portal' | 'Patient portal';
  email: string;
}) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white">
            <Activity className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-base font-bold text-slate-950">MedPulse</span>
            <span className="block text-xs font-medium text-slate-500">{role}</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden max-w-56 truncate text-sm text-slate-500 sm:block">{email}</span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
