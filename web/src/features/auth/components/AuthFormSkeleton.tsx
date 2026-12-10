import { Skeleton } from '@/components/ui/skeleton';

/** Stands in for a form in the static HTML until the browser reads ?next= and renders it. */
export function AuthFormSkeleton({ fields }: { fields: number }) {
  return (
    <div className="flex flex-col gap-5" aria-hidden>
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-full" />
        </div>
      ))}
      <Skeleton className="h-8 w-full" />
    </div>
  );
}
