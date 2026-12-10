'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { useGetPostsInfiniteQuery } from '../api/posts-api';
import { PostFeed } from './PostFeed';
import { PostSearch } from './PostSearch';

/** The home page feed: newest posts first, searchable, "Load more" for older ones. */
export function PostList() {
  const q = useSearchParams().get('q')?.trim() || undefined;
  const query = useGetPostsInfiniteQuery({ q });

  return (
    <div className="flex flex-col gap-6">
      {/* key: a new ?q= (e.g. back button) resets the input to the URL's value */}
      <PostSearch key={q ?? ''} q={q} />
      <PostFeed
        query={query}
        empty={
          q ? (
            <EmptyState title={`No posts match “${q}”`} />
          ) : (
            <EmptyState title="No posts yet">
              <Button asChild>
                <Link href="/posts/new">Write the first one</Link>
              </Button>
            </EmptyState>
          )
        }
      />
    </div>
  );
}
