'use client';

import { PencilIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { selectCurrentUser } from '@/features/auth';
import { useAppSelector } from '@/store/hooks';
import { DeletePostButton } from './DeletePostButton';

/**
 * Edit and delete, shown only to the post's author. The page around it is cached for
 * everyone, so who may edit is decided here in the browser (the API enforces it anyway).
 */
export function PostOwnerActions({
  post,
}: {
  post: { id: string; slug: string; title: string; author: { id: string } };
}) {
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);
  if (user?.id !== post.author.id) return null;

  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" asChild>
        <Link href={`/posts/${post.slug}/edit`}>
          <PencilIcon aria-hidden />
          Edit
        </Link>
      </Button>
      <DeletePostButton post={post} onDeleted={() => router.replace('/me/posts')} />
    </div>
  );
}
