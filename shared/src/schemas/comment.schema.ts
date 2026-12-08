import { z } from 'zod';

export const COMMENT_MAX = 1_000;

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Comment cannot be empty').max(COMMENT_MAX),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
