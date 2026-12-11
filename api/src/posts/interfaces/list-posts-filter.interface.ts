import type { PageCursor } from '../../common/cursor.js';

export interface ListPostsFilter {
  /** Rows to return: the page size + 1, to know whether another page exists. */
  take: number;
  /** Rows always come back newest first, whichever way the cursor points. */
  cursor?: PageCursor;
  search?: string;
  authorId?: string;
}
