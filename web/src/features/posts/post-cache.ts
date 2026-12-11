/** ISR: seconds before a cached post page is regenerated in the background. */
export const POST_REVALIDATE_SECONDS = 300;

export function postTag(slug: string): string {
  return `post:${slug}`;
}
