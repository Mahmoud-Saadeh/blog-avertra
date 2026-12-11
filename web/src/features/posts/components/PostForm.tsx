'use client';

import { createPostSchema, POST_CONTENT_MAX, POST_TITLE_MAX, type PostDetail } from '@blog/shared';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { FormAlert } from '@/components/form/FormAlert';
import { FormField } from '@/components/form/FormField';
import { FormTextarea } from '@/components/form/FormTextarea';
import { SubmitButton } from '@/components/form/SubmitButton';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { useSchemaForm } from '@/hooks/use-schema-form';
import { refreshPostPage } from '../actions';
import { useCreatePostMutation, useUpdatePostMutation } from '../api/posts-api';

/** Writes a new post, or edits `post` when given. */
export function PostForm({ post }: { post?: PostDetail }) {
  const router = useRouter();
  const [createPost, created] = useCreatePostMutation();
  const [updatePost, updated] = useUpdatePostMutation();
  const pending = created.isLoading || updated.isLoading;

  const { onSubmit, fieldErrors, formError } = useSchemaForm({
    // Both fields are always sent, so an edit is checked like a new post.
    schema: createPostSchema,
    fields: ['title', 'content'],
    submit: (values) => (post ? updatePost({ id: post.id, changes: values }) : createPost(values)),
    onSuccess: async (saved: PostDetail) => {
      // After a create too: a visit before the post existed may have cached a 404 at its URL.
      await refreshPostPage(saved.slug);
      toast.success(post ? 'Post updated' : 'Post published');
      router.push(`/posts/${saved.slug}`);
    },
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        {formError && <FormAlert message={formError} />}
        <FormField
          label="Title"
          name="title"
          defaultValue={post?.title}
          maxLength={POST_TITLE_MAX}
          required
          error={fieldErrors.title}
        />
        <FormTextarea
          label="Content"
          name="content"
          defaultValue={post?.content}
          maxLength={POST_CONTENT_MAX}
          rows={14}
          required
          description="Plain text. Line breaks are kept."
          error={fieldErrors.content}
        />
        <div className="flex gap-2">
          <SubmitButton pending={pending}>
            {post ? (pending ? 'Saving…' : 'Save changes') : pending ? 'Publishing…' : 'Publish'}
          </SubmitButton>
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
