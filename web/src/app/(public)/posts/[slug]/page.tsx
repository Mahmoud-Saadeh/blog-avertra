import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchPost, PostArticle } from '@/features/posts';

// ISR, same as POST_REVALIDATE_SECONDS (Next needs a literal here).
export const revalidate = 300;

// Nothing at build time (the build needs no API): every post renders on demand.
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
