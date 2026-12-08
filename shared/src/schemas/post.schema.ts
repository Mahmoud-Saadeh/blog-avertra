import { z } from 'zod';

export const POST_TITLE_MAX = 150;
export const POST_CONTENT_MAX = 20_000;

const title = z.string().trim().min(3, 'Title must be at least 3 characters').max(POST_TITLE_MAX);
const content = z
  .string()
  .trim()
  .min(10, 'Content must be at least 10 characters')
  .max(POST_CONTENT_MAX);

export const createPostSchema = z.object({ title, content });

export const updatePostSchema = z
  .object({ title, content })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
