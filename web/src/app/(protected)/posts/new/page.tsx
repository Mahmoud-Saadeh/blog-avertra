import type { Metadata } from 'next';
import { PostForm } from '@/features/posts';

export const metadata: Metadata = { title: 'Write a post' };

export default function NewPostPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Write a post</h1>
      <PostForm />
    </div>
  );
}
