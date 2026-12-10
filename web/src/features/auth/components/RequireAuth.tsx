'use client';

import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { useAppSelector } from '@/store/hooks';
import { selectAuthStatus } from '../auth.slice';

/**
 * Client-side guard for pages that need a user. proxy.ts already redirects visitors without
 * the session hint; this catches a hint whose session turned out to be dead.
 */
export function RequireAuth({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const router = useRouter();
  const status = useAppSelector(selectAuthStatus);

  useEffect(() => {
    if (status !== 'anonymous') return;
    const next = window.location.pathname + window.location.search;
    router.replace(`/login?next=${encodeURIComponent(next)}`);
  }, [status, router]);

  return status === 'authenticated' ? children : fallback;
}
