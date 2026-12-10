'use client';

import type { CursorPage, PostSummary } from '@blog/shared';
import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { ReactNode } from 'react';
import { FormAlert } from '@/components/form/FormAlert';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/api-error';
import { PostCard } from './PostCard';
import { PostListSkeleton } from './PostListSkeleton';

/** The parts of an RTK Query infinite query result that a feed needs. */
export interface FeedQuery {
  data?: { pages: CursorPage<PostSummary>[] };
  isLoading: boolean;
  isError: boolean;
  error?: FetchBaseQueryError | SerializedError;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
  refetch: () => unknown;
}

/**
 * A paged list of posts with "Load more" (cursor paging), plus its loading, error and
 * empty states. Shared by the home page and My posts.
 */
export function PostFeed({
  query,
  empty,
  actions,
}: {
  query: FeedQuery;
  empty: ReactNode;
  actions?: (post: PostSummary) => ReactNode;
}) {
  const posts = query.data?.pages.flatMap((page) => page.data) ?? [];

  if (query.isLoading) return <PostListSkeleton />;

  if (query.isError && posts.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <FormAlert message={errorMessage(query.error, 'Could not load posts.')} />
        <Button variant="outline" onClick={() => query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (posts.length === 0) return empty;

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y">
        {posts.map((post) => (
          <li key={post.id}>
            <PostCard post={post} actions={actions?.(post)} />
          </li>
        ))}
      </ul>
      {query.isError && <FormAlert message={errorMessage(query.error, 'Could not load more.')} />}
      {query.hasNextPage && (
        <Button
          variant="outline"
          className="self-center"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
        </Button>
      )}
    </div>
  );
}
