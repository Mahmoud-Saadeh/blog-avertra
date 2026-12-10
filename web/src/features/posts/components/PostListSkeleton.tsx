import { Skeleton } from '@/components/ui/skeleton';

export function PostListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col divide-y" aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex flex-col gap-2 py-5">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ))}
    </div>
  );
}
