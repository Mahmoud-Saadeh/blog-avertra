import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

/** A position in a list sorted newest first by (createdAt, id). */
export interface Cursor {
  createdAt: Date;
  id: string;
}

/** `next` reads the older items after the cursor, `prev` the newer ones before it. */
export interface PageCursor extends Cursor {
  direction: 'next' | 'prev';
}

const cursorShape = z.object({
  createdAt: z.iso.datetime(),
  id: z.uuid(),
  direction: z.enum(['next', 'prev']),
});

/** Opaque to clients (base64url JSON), so the format can change. */
export function encodeCursor(
  { createdAt, id }: Cursor,
  direction: PageCursor['direction'],
): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id, direction }),
  ).toString('base64url');
}

export function decodeCursor(value: string): PageCursor {
  try {
    const json: unknown = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    const { createdAt, id, direction } = cursorShape.parse(json);
    return { createdAt: new Date(createdAt), id, direction };
  } catch {
    throw new BadRequestException({ message: 'Invalid cursor', code: 'INVALID_CURSOR' });
  }
}

/**
 * Turns `limit + 1` rows (newest first) into a page. The extra row only says that more exist
 * in the direction we moved; going back, older items always exist (we came from them).
 */
export function toPage<T extends Cursor>(rows: T[], limit: number, cursor?: PageCursor) {
  const backward = cursor?.direction === 'prev';
  const hasMore = rows.length > limit;
  const data = backward ? rows.slice(-limit) : rows.slice(0, limit);
  const hasNext = backward || hasMore;
  const hasPrev = backward ? hasMore : cursor !== undefined;

  const first = data.at(0);
  const last = data.at(-1);
  return {
    data,
    nextCursor: hasNext && last ? encodeCursor(last, 'next') : null,
    prevCursor: hasPrev && first ? encodeCursor(first, 'prev') : null,
  };
}
