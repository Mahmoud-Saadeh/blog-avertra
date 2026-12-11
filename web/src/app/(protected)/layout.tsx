import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { RequireAuth } from '@/features/auth';

export default function ProtectedLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <RequireAuth fallback={<PageSkeleton />}>{children}</RequireAuth>
    </div>
  );
}
