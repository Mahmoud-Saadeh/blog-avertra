'use client';

import { Button } from '@/components/ui/button';

/** Unexpected failures while rendering a page (e.g. the API is down). */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground">We couldn’t load this page. Please try again.</p>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
