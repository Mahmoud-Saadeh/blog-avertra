import type { Post } from '../../generated/prisma/client.js';

/** The slug isn't editable, so links keep working. */
export type PostChanges = Partial<Pick<Post, 'title' | 'content' | 'excerpt'>>;
