const SAME_ORIGIN = 'http://same.invalid';

/**
 * Where to go after signing in: only a path on this site. Parsed with the browser's own
 * rules, so tricks like //evil.example or /\evil.example land off-site and are refused.
 */
export function safeRedirect(next: string | string[] | undefined, fallback = '/') {
  if (typeof next !== 'string') return fallback;
  try {
    const url = new URL(next, SAME_ORIGIN);
    return url.origin === SAME_ORIGIN ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch {
    return fallback;
  }
}
