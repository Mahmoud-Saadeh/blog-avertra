import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Site header. The actions come in as children (the app passes the auth feature's menu),
 * so shared layout code doesn't depend on a feature.
 */
export function Header({ children }: { children: ReactNode }) {
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-semibold">
          Blog
        </Link>
        <nav aria-label="Main">{children}</nav>
      </div>
    </header>
  );
}
