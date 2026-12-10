import type { PostRecord } from './post-record.type.js';

/** Lists never load the full content (up to 20,000 characters per post). */
export type PostListItem = Omit<PostRecord, 'content'>;
