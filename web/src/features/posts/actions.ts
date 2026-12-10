'use server';

import { postSlugSchema } from '@blog/shared';
import { updateTag } from 'next/cache';
import { postTag } from './post-cache';

/**
 * Expires a post page's cached data after its author changed or deleted it, so the next
 * visit renders fresh content instead of waiting for the ISR interval. It only expires a
 * cache entry: the change itself was already authorised by the API.
 */
export async function refreshPostPage(slug: string): Promise<void> {
  updateTag(postTag(postSlugSchema.parse(slug)));
}
