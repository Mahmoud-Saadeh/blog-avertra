import type { Prisma } from '../../generated/prisma/client.js';

/** Derived from the Prisma model, so a new column shows up here by itself. */
export type PostRecord = Prisma.PostGetPayload<{
  include: { author: { select: { id: true; name: true } } };
}>;
