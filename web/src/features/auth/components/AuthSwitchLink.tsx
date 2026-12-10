'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useRedirectTarget } from '../hooks/use-redirect-target';
import { withNext } from '../with-next';

/** "Sign in" ⇄ "Create one": keeps ?next= so the user still lands where they were going. */
export function AuthSwitchLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={withNext(href, useRedirectTarget())} className="font-medium underline">
      {children}
    </Link>
  );
}
