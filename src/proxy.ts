import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SUBDOMAIN_ROUTE_MAP: Record<string, string> = {
  hardware: '/hardware',
  arch: '/architecture',
  tour: '/care-in-practice',
  live: '/simulation',
  vault: '/vault',
  caregiver: '/caregiver',
  er: '/er-triage',
  asha: '/asha',
  admin: '/admin/devices',
  qr: '/emergency',
};

const PASSTHROUGH_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  'www',
  'medisync-signal4',
  'medisync-carelink',
]);

/**
 * Next.js 16 Proxy for host-header subdomain routing while keeping path routes
 * (e.g. /hardware, /vault, /admin/devices) and API/model assets intact.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never rewrite API endpoints, Next internals, 3D model binaries/GLBs, or static files
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/models/') ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const rawHost =
    request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  const hostname = rawHost.toLowerCase().split(':')[0];
  const parts = hostname.split('.');
  const candidateSubdomain = parts.length > 1 ? parts[0] : '';

  if (
    candidateSubdomain &&
    !PASSTHROUGH_HOSTS.has(candidateSubdomain) &&
    Object.prototype.hasOwnProperty.call(SUBDOMAIN_ROUTE_MAP, candidateSubdomain)
  ) {
    const targetPrefix = SUBDOMAIN_ROUTE_MAP[candidateSubdomain];
    if (!pathname.startsWith(targetPrefix)) {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname =
        pathname === '/' ? targetPrefix : `${targetPrefix}${pathname}`;

      const requestHeaders = new Headers(request.headers);
      requestHeaders.set('x-carelink-subdomain', candidateSubdomain);

      return NextResponse.rewrite(rewriteUrl, {
        request: { headers: requestHeaders },
      });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|models|favicon.ico|.*\\..*).*)',
  ],
};
