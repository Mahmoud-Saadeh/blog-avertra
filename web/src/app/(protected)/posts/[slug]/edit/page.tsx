import type { Metadata } from 'next';
import { EditPost } from '@/features/posts';

export const metadata: Metadata = { title: 'Edit post' };

export default async function EditPostPage({ params }: PageProps<'/posts/[slug]/edit'>) {
  const { slug } = await params;
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit post</h1>
      <EditPost slug={slug} />
    </div>
  );
}
