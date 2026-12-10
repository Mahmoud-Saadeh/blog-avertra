import type { PostDetail } from '@blog/shared';
import { formatDate } from '@/lib/format-date';
import { PostOwnerActions } from './PostOwnerActions';

/**
 * A full post. A server component: its HTML is part of the cached (ISR) page.
 * Content is plain text rendered as text (never as HTML), so it can't inject markup.
 */
export function PostArticle({ post }: { post: PostDetail }) {
  const edited = post.updatedAt !== post.createdAt;
  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 border-b pb-6">
        <h1 className="text-3xl leading-tight font-bold tracking-tight break-words">
          {post.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          By {post.author.name} ·{' '}
          <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
          {edited && (
            <>
              {' '}
              · Edited <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time>
            </>
          )}
        </p>
        <PostOwnerActions post={post} />
      </header>
      <div className="leading-7 break-words whitespace-pre-wrap">{post.content}</div>
    </article>
  );
}
