import { SESSION_HINT_COOKIE } from '@blog/shared';

/** Browser only: whether the API's session hint cookie is present (it holds no token). */
export function hasSessionHint(): boolean {
  return document.cookie.split('; ').some((cookie) => cookie.startsWith(`${SESSION_HINT_COOKIE}=`));
}
