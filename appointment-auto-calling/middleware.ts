import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseConfig } from '@/lib/supabase-config';

export async function middleware(request: NextRequest) {
  const { url, key } = getSupabaseConfig();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  let role: 'staff' | 'doctor' | 'patient' | null = null;
  if (user) {
    const { data: roleEntry, error: roleError } = await supabase
      .from('clinic_user_roles')
      .select('role')
      .maybeSingle();
    if (roleError) {
      console.error('Could not verify clinic user role:', roleError.message);
    } else {
      if (roleEntry?.role === 'staff') {
        const { data: staffEntry, error: staffError } = await supabase
          .from('clinic_staff_allowlist')
          .select('email')
          .maybeSingle();
        if (staffError) {
          console.error('Could not verify clinic staff access:', staffError.message);
        } else if (staffEntry) {
          role = 'staff';
        }
      } else if (roleEntry && ['doctor', 'patient'].includes(roleEntry.role)) {
        role = roleEntry.role as 'doctor' | 'patient';
      }
    }
  }

  const path = request.nextUrl.pathname;
  const destinationByRole = {
    staff: '/dashboard',
    doctor: '/doctor',
    patient: '/patient',
  } as const;
  const requiredRole = path.startsWith('/dashboard')
    ? 'staff'
    : path.startsWith('/doctor')
      ? 'doctor'
      : path.startsWith('/patient')
        ? 'patient'
        : null;
  const isAuthEntry = path === '/login' || path === '/register';
  const isAuthFlow = path.startsWith('/auth/') || path === '/reset-password' || path === '/update-password';

  if (requiredRole && role !== requiredRole) {
    const target = role ? destinationByRole[role] : '/login';
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = target;
    redirectUrl.search = '';
    const redirectResponse = NextResponse.redirect(redirectUrl);
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }

  if (role && isAuthEntry && !isAuthFlow) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = destinationByRole[role];
    redirectUrl.search = '';
    const redirectResponse = NextResponse.redirect(redirectUrl);
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
