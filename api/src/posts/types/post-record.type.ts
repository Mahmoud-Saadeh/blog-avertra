import type { Prisma } from '../../generated/prisma/client.js';

/**
 * A post as the repositories return it, always with its author's public fields.
 * Derived from the Prisma model, so a new column shows up here by itself.
 */
export type PostRecord = Prisma.PostGetPayload<{
  include: { author: { select: { id: true; name: true } } };
}>;
