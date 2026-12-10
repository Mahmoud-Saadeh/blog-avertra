const SAME_ORIGIN = 'http://same.invalid';

/**
 * Where to go after signing in: only a path on this site. The URL parser applies the
 * browser's rules (drops tabs and newlines, reads \ as /), so tricks like //evil.example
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
