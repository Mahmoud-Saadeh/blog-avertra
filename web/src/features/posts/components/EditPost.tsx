'use client';

import Link from 'next/link';
import { EmptyState } from '@/components/EmptyState';
import { FormAlert } from '@/components/form/FormAlert';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { Button } from '@/components/ui/button';
import { selectCurrentUser } from '@/features/auth';
import { apiError, errorMessage } from '@/lib/api-error';
import { useAppSelector } from '@/store/hooks';
import { useGetPostQuery } from '../api/posts-api';
import { PostForm } from './PostForm';

/** Loads the post fresh from the API (not the cached page) and checks it's the user's own. */
export function EditPost({ slug }: { slug: string }) {
  const user = useAppSelector(selectCurrentUser);
  const { data: post, isLoading, error } = useGetPostQuery(slug);

  if (isLoading) return <PageSkeleton />;

  if (apiError(error)?.statusCode === 404) {
    return (
      <EmptyState title="This post doesn’t exist">
        <Button variant="outline" asChild>
          <Link href="/me/posts">Back to my posts</Link>
        </Button>
      </EmptyState>
    );
  }
  if (!post) return <FormAlert message={errorMessage(error, 'Could not load the post.')} />;

  if (post.author.id !== user?.id) {
    return <FormAlert message="You can only edit your own posts." />;
  }

  return <PostForm post={post} />;
}
