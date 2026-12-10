import type { Post } from '../../generated/prisma/client.js';

/** Fields an edit may change. The slug stays, so links keep working. */
export type PostChanges = Partial<Pick<Post, 'title' | 'content' | 'excerpt'>>;
