import type { PostRecord } from './post-record.type.js';

/** Lists never load the full content. */
export type PostListItem = Omit<PostRecord, 'content'>;
