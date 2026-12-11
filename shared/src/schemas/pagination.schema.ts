import { z } from 'zod';

export const cursorQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const listPostsQuerySchema = cursorQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
});

export type CursorQuery = z.infer<typeof cursorQuerySchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;

/** Every paged list: nextCursor for older items, prevCursor for newer; null when there are none. */
export const cursorPageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    data: z.array(item),
    nextCursor: z.string().nullable(),
    prevCursor: z.string().nullable(),
  });

export interface CursorPage<T> {
  data: T[];
  nextCursor: string | null;
  prevCursor: string | null;
}
