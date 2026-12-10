import { SESSION_HINT_COOKIE } from '@blog/shared';
import { type NextRequest, NextResponse } from 'next/server';

/**
 * Sends visitors without a session to sign in before a protected page renders.
 * An optimistic check on the hint cookie only (no token is verified here): the page's
 * RequireAuth handles a dead session, and the API rejects every unauthorised request.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_HINT_COOKIE)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const login = new URL('/login', request.url);
  login.searchParams.set('next', `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  // The pages that need a signed-in user (the (protected) route group).
  matcher: ['/posts/new', '/posts/:slug/edit', '/me/:path*'],
};
