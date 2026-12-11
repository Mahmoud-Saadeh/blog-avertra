'use server';

import { postSlugSchema } from '@blog/shared';
import { updateTag } from 'next/cache';
import { postTag } from './post-cache';

/**
 * Expires a post page's cache, so the next visit doesn't wait for the ISR interval. Only a
 * cache entry: the change itself was already authorised by the API.
 */
export async function refreshPostPage(slug: string): Promise<void> {
  updateTag(postTag(postSlugSchema.parse(slug)));
}
