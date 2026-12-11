/**
 * "A session probably exists". No credential, so not HttpOnly: the web app reads it to skip
 * GET /auth/me for anonymous visitors, and in proxy.ts to redirect them from protected pages.
 */
export const SESSION_HINT_COOKIE = 'has_session';
