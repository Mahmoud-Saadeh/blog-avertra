'use client';

import { PencilIcon } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { useGetMyPostsInfiniteQuery } from '../api/posts-api';
import { DeletePostButton } from './DeletePostButton';
import { PostFeed } from './PostFeed';

/** The signed-in user's posts, newest first, each with edit and delete. */
export function MyPosts() {
  const query = useGetMyPostsInfiniteQuery();

  return (
    <PostFeed
      query={query}
      empty={
        <EmptyState title="You haven’t written anything yet">
          <Button asChild>
            <Link href="/posts/new">Write your first post</Link>
          </Button>
        </EmptyState>
      }
      actions={(post) => (
        <>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/posts/${post.slug}/edit`}>
              <PencilIcon aria-hidden />
              Edit
            </Link>
          </Button>
          <DeletePostButton post={post} />
        </>
      )}
    />
  );
}
