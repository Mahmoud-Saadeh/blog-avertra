import { z } from 'zod';

/** For response schemas: dates leave the API as ISO strings. */
export const isoDate = z.date().transform((date) => date.toISOString());

/** The only user shape that leaves the API: other keys, passwordHash included, are dropped. */
export const publicUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  createdAt: isoDate,
});

export const authorSummarySchema = z.object({ id: z.string(), name: z.string() });

export type PublicUser = z.output<typeof publicUserSchema>;
export type AuthorSummary = z.output<typeof authorSummarySchema>;
