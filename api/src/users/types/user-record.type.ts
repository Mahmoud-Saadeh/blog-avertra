import type { User } from '../../generated/prisma/client.js';

/** A user as the rest of the API sees it: never with the password hash. */
export type UserRecord = Omit<User, 'passwordHash'>;
