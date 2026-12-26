export function getAuthErrorMessage(error: unknown, fallback: string) {
  if (!error || typeof error !== 'object') {
    return fallback;
  }

  const message =
    'message' in error && typeof error.message === 'string'
      ? error.message
      : '';
  const status =
    'status' in error && typeof error.status === 'number'
      ? error.status
      : undefined;

  if (status === 429 || /rate.?limit|too many requests/i.test(message)) {
    return 'Too many email attempts. Wait before trying again. Supabase’s default email service has strict sending limits; configure custom SMTP for ongoing testing. If you already registered, check your inbox and sign in after confirming your email.';
  }

  if (/invalid login credentials/i.test(message)) {
    return 'Email or password is incorrect.';
  }

  if (/email not confirmed|confirm your email/i.test(message)) {
    return 'Confirm your email from the message Supabase sent, then sign in again. If it never arrived, ask the clinic to check its email delivery settings.';
  }

  if (/email address not authorized/i.test(message)) {
    return 'Supabase’s default email service only sends to authorized team addresses. Configure custom SMTP to send to other addresses.';
  }

  return message || fallback;
}
