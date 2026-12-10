'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { useAppSelector } from '@/store/hooks';
import { selectAuthStatus } from '../auth.slice';

/**
 * Client-side guard for pages that need a user. proxy.ts already redirects visitors without
 * the session hint; this catches a hint whose session turned out to be dead.
 * The API stays the real gate: this only decides what to render.
 */
export function RequireAuth({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = useAppSelector(selectAuthStatus);

  useEffect(() => {
    if (status !== 'anonymous') return;
    const query = searchParams.toString();
    const next = query ? `${pathname}?${query}` : pathname;
    router.replace(`/login?next=${encodeURIComponent(next)}`);
  }, [status, pathname, searchParams, router]);

  return status === 'authenticated' ? children : fallback;
}
