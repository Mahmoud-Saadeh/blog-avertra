'use client';

import { useSearchParams } from 'next/navigation';
import { safeRedirect } from '@/lib/safe-redirect';

/** ?next=, made safe. Read in the browser to keep the auth pages static: use inside <Suspense>. */
export function useRedirectTarget(): string {
  return safeRedirect(useSearchParams().get('next') ?? undefined);
}
