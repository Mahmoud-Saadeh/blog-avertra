'use client';

import { Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/api-error';
import { refreshPostPage } from '../actions';
import { useDeletePostMutation } from '../api/posts-api';

/** Delete with a confirmation dialog. The dialog stays open (and busy) until the API answers. */
export function DeletePostButton({
  post,
  onDeleted,
}: {
  post: { id: string; slug: string; title: string };
  onDeleted?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [deletePost, { isLoading }] = useDeletePostMutation();

  async function onConfirm() {
    const { error } = await deletePost(post.id);
    if (error) {
      toast.error(errorMessage(error, 'Could not delete the post.'));
      return;
    }
    // The cached post page would keep showing the post until its ISR interval ends.
    await refreshPostPage(post.slug);
    setOpen(false);
    toast.success('Post deleted');
    onDeleted?.();
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isLoading && setOpen(next)}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm">
          <Trash2Icon aria-hidden />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this post?</AlertDialogTitle>
          <AlertDialogDescription>
            “{post.title}” will be removed for good. This can’t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          {/* A plain button, not AlertDialogAction: that one closes before the request ends. */}
          <Button variant="destructive" disabled={isLoading} onClick={onConfirm}>
            {isLoading ? 'Deleting…' : 'Delete'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
