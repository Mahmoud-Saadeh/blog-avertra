/** Keeps the post-sign-in destination when switching between sign in and sign up. */
export function withNext(path: string, redirectTo: string) {
  return redirectTo === '/' ? path : `${path}?next=${encodeURIComponent(redirectTo)}`;
}
