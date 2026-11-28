import { NextRequest, NextResponse } from 'next/server';
import { checkBasicAuth } from './lib/basicAuth';

// No default login: the username and password come only from Vercel's environment settings.
// If they're missing, the site stays locked rather than falling back to a known password.
const VALID_USER = process.env.AUTH_USER;
const VALID_PASS = process.env.AUTH_PASS;

export function middleware(req: NextRequest) {
  if (!VALID_USER || !VALID_PASS) {
    return new NextResponse('Login is not configured: set AUTH_USER and AUTH_PASS in Vercel.', { status: 503 });
  }

  if (checkBasicAuth(req.headers.get('authorization'), VALID_USER, VALID_PASS)) {
    return NextResponse.next();
  }

  return new NextResponse('Access denied', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Mission Control"' },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
