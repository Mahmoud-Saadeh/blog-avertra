import type { PostDetail } from '@blog/shared';
import { apiUrl } from '@/lib/server-env';
import { POST_REVALIDATE_SECONDS, postTag } from '../post-cache';

/**
 * Server only: one post for the post page, cached (ISR) under its tag. Returns null when
 * the post doesn't exist; any other failure throws, so the page shows its error boundary.
 * Next.js dedupes this between generateMetadata and the page within one render.
 */
export async function fetchPost(slug: string): Promise<PostDetail | null> {
  const response = await fetch(`${apiUrl()}/api/v1/posts/${encodeURIComponent(slug)}`, {
    next: { revalidate: POST_REVALIDATE_SECONDS, tags: [postTag(slug)] },
  });
  // 400: not a valid slug at all; 404: no such post. Both are "not found" for a reader.
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error(`The API answered ${response.status} for post "${slug}"`);
  return (await response.json()) as PostDetail;
}
