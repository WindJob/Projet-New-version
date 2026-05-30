import { NextResponse } from 'next/server';

// Auth protection is handled client-side in layout files.
// This middleware only handles basic redirects.
export function middleware(request) {
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
