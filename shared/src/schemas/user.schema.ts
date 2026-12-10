import { z } from 'zod';

/** Dates leave the API as ISO strings. Response schemas only: they parse what the API returns. */
export const isoDate = z.date().transform((date) => date.toISOString());

/**
 * The only user shape that leaves the API. z.object drops every other key, so
 * passwordHash (or any column added later) can't reach a response.
 */
export const publicUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  createdAt: isoDate,
});

export const authorSummarySchema = z.object({ id: z.string(), name: z.string() });

export type PublicUser = z.output<typeof publicUserSchema>;
export type AuthorSummary = z.output<typeof authorSummarySchema>;
