import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">This page doesn’t exist, or the post was deleted.</p>
      <Button asChild>
        <Link href="/">Back to the latest posts</Link>
      </Button>
    </div>
  );
}
