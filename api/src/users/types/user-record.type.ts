import type { User } from '../../generated/prisma/client.js';

export type UserRecord = Omit<User, 'passwordHash'>;
