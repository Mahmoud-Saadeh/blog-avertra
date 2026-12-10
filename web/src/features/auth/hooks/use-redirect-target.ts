'use client';

import { useSearchParams } from 'next/navigation';
import { safeRedirect } from '@/lib/safe-redirect';

/**
 * Where to go after signing in, from ?next=. Reading the URL in the browser keeps the
 * auth pages static: the component using this must sit inside a <Suspense> boundary.
 */
export function useRedirectTarget(): string {
  return safeRedirect(useSearchParams().get('next') ?? undefined);
}
