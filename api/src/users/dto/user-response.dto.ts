import type { PublicUser } from '@blog/shared';
import type { UserRecord } from '../types/user-record.type.js';

/** The only user shape that leaves the API. Fields are picked, not spread, so a new column can't leak. */
export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}
