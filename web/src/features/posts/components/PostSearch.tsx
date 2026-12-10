'use client';

import { SearchIcon, XIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Search box for the home page. The query lives in the URL (?q=), so results can be shared. */
export function PostSearch({ q }: { q?: string }) {
  const router = useRouter();

  function search(value: string) {
    router.replace(value ? `/?q=${encodeURIComponent(value)}` : '/', { scroll: false });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    search(String(new FormData(event.currentTarget).get('q') ?? '').trim());
  }

  return (
    <form role="search" onSubmit={onSubmit} className="flex gap-2">
      <Input
        name="q"
        type="search"
        defaultValue={q}
        maxLength={100}
        placeholder="Search posts"
        aria-label="Search posts"
      />
      <Button type="submit" variant="outline" aria-label="Search">
        <SearchIcon aria-hidden />
      </Button>
      {q && (
        <Button type="button" variant="ghost" aria-label="Clear search" onClick={() => search('')}>
          <XIcon aria-hidden />
        </Button>
      )}
    </form>
  );
}
