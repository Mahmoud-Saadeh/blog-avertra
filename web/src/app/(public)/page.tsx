import { Suspense } from 'react';
import { PostList, PostListSkeleton } from '@/features/posts';

/** Static shell; the feed reads ?q= and loads in the browser, behind <Suspense>. */
export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Latest posts</h1>
      <Suspense fallback={<PostListSkeleton />}>
        <PostList />
      </Suspense>
    </div>
  );
}
