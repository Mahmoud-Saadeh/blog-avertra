/**
 * Set by the API next to the session cookies, with the refresh token's lifetime and Path=/.
 * It holds no credential, only "a session probably exists", so it is not HttpOnly: the web
 * app reads it in the browser to skip GET /auth/me for visitors who never signed in (pages
 * stay static), and in proxy.ts to redirect them away from protected pages.
 */
export const SESSION_HINT_COOKIE = 'has_session';
