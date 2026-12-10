import { PenSquareIcon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { MyPosts } from '@/features/posts';

export const metadata: Metadata = { title: 'My posts' };

export default function MyPostsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">My posts</h1>
        <Button asChild>
          <Link href="/posts/new">
            <PenSquareIcon aria-hidden />
            Write
          </Link>
        </Button>
      </div>
      <MyPosts />
    </div>
  );
}
