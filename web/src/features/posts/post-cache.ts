/** Seconds a cached post page is served before it is regenerated in the background (ISR). */
export const POST_REVALIDATE_SECONDS = 300;

/** Cache tag of one post page's data: expired on demand after the author edits or deletes it. */
export function postTag(slug: string): string {
  return `post:${slug}`;
}
