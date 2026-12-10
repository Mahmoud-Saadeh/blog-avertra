import type { PageCursor } from '../../common/cursor.js';

export interface ListPostsFilter {
  /** Rows to return: the page size + 1, to know whether another page exists. */
  take: number;
  /** `next`: the older rows after it; `prev`: the newer rows before it. Rows always come back newest first. */
  cursor?: PageCursor;
  /** Case-insensitive search in the title and content. */
  search?: string;
  authorId?: string;
}
