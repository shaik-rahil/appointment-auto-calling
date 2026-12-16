import { redirect } from 'next/navigation';
import { getAuthenticatedAccess } from '@/lib/auth';

export default async function Home() {
  const access = await getAuthenticatedAccess();
  if (!access) redirect('/login');
  redirect(access.role === 'staff' ? '/dashboard' : `/${access.role}`);
}
