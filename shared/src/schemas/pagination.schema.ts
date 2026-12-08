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

export interface CursorPage<T> {
  data: T[];
  nextCursor: string | null;
}
