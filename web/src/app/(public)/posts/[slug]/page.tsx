import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchPost, PostArticle } from '@/features/posts';

// ISR: each post page is rendered on its first visit, then served from the cache and
// regenerated in the background at most every 5 minutes (POST_REVALIDATE_SECONDS).
// Edits and deletes expire it at once through the post's cache tag.
export const revalidate = 300;

// No post is rendered at build time (the build needs no API); all are rendered on demand.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<'/posts/[slug]'>): Promise<Metadata> {
  const post = await fetchPost((await params).slug);
  if (!post) return { title: 'Post not found' };
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: { type: 'article', title: post.title, description: post.excerpt },
  };
}

export default async function PostPage({ params }: PageProps<'/posts/[slug]'>) {
  const post = await fetchPost((await params).slug);
  if (!post) notFound();
  return <PostArticle post={post} />;
}
