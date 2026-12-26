import { NextResponse } from 'next/server';
import { getAuthenticatedAccess } from '@/lib/auth';

export async function GET() {
  const access = await getAuthenticatedAccess();
  if (!access) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  return NextResponse.json({
    email: access.user.email || '',
    role: access.role,
  });
}
