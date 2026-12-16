import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MedPulse · Clinic and Patient Portals',
  description: 'Secure appointment access for patients, doctors, and clinic staff',
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 antialiased">{children}</body>
    </html>
  );
}
