const productionSiteUrl = 'https://appointment-auto-cal-cdzeekzg.onslate.in';

export function getAuthCallbackUrl(nextPath: '/' | '/patient' | '/update-password', currentOrigin: string) {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const siteUrl =
    configuredSiteUrl ||
    (process.env.NODE_ENV === 'production' ? productionSiteUrl : currentOrigin);
  const callbackUrl = new URL('/auth/callback', siteUrl);
  callbackUrl.searchParams.set('next', nextPath);
  return callbackUrl.toString();
}
