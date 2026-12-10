'use client';

import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { useAppSelector } from '@/store/hooks';
import { selectAuthStatus } from '../auth.slice';

/** Sign-in and sign-up pages are pointless once signed in: move on to the destination. */
export function RedirectIfSignedIn({ to, children }: { to: string; children: ReactNode }) {
  const router = useRouter();
  const status = useAppSelector(selectAuthStatus);

  useEffect(() => {
    if (status === 'authenticated') router.replace(to);
  }, [status, to, router]);

  return children;
}
