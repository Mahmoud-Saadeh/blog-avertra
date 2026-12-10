import type { Post } from '../../generated/prisma/client.js';

export type NewPost = Pick<Post, 'title' | 'slug' | 'content' | 'excerpt' | 'authorId'>;
