import { z } from 'zod';
import { authorSummarySchema, isoDate } from './user.schema.js';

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

// Route params: a malformed id is a 400 here, not a database error later.
export const postIdSchema = z.uuid('Invalid post id');
export const postSlugSchema = z.string().trim().min(1).max(200);

// Responses: the API returns posts in exactly these shapes (unknown keys are dropped).
export const postSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string(),
  author: authorSummarySchema,
  createdAt: isoDate,
  updatedAt: isoDate,
});
export const postDetailSchema = postSummarySchema.extend({ content: z.string() });

export type PostSummary = z.output<typeof postSummarySchema>;
export type PostDetail = z.output<typeof postDetailSchema>;
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
