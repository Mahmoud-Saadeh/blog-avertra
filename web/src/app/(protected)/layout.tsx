import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { RequireAuth } from '@/features/auth';

/**
 * Pages that need a signed-in user. proxy.ts already redirected visitors without a
 * session; RequireAuth covers a session that turned out to be dead. The API is the gate.
 */
export default function ProtectedLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <RequireAuth fallback={<PageSkeleton />}>{children}</RequireAuth>
    </div>
  );
}
