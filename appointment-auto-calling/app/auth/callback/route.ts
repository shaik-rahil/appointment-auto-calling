import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/utils/supabase/server';

function getSafeNextPath(value: string | null) {
  return value && ['/', '/patient', '/doctor', '/dashboard', '/update-password'].includes(value)
    ? value
    : '/';
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const tokenHash = requestUrl.searchParams.get('token_hash');
  const type = requestUrl.searchParams.get('type');
  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(
        new URL(getSafeNextPath(requestUrl.searchParams.get('next')), requestUrl.origin)
      );
    }

    console.error('Supabase auth callback failed:', error.message);
  } else if (
    tokenHash &&
    (type === 'signup' ||
      type === 'invite' ||
      type === 'magiclink' ||
      type === 'recovery' ||
      type === 'email' ||
      type === 'email_change')
  ) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (!error) {
      return NextResponse.redirect(
        new URL(getSafeNextPath(requestUrl.searchParams.get('next')), requestUrl.origin)
      );
    }

    console.error('Supabase email verification failed:', error.message);
  }

  return NextResponse.redirect(new URL('/login?error=auth_callback_failed', requestUrl.origin));
}
