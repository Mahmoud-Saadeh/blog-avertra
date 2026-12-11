import type { PostSummary } from '@blog/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatDate } from '@/lib/format-date';

export function PostCard({ post, actions }: { post: PostSummary; actions?: ReactNode }) {
  return (
    <article className="flex flex-col gap-2 py-5">
      <h2 className="text-lg leading-snug font-semibold break-words">
        <Link href={`/posts/${post.slug}`} className="hover:underline">
          {post.title}
        </Link>
      </h2>
      <p className="text-sm break-words text-muted-foreground">
        By {post.author.name} · <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
      </p>
      <p className="text-sm leading-relaxed break-words">{post.excerpt}</p>
      {actions && <div className="flex gap-2 pt-1">{actions}</div>}
    </article>
  );
}
