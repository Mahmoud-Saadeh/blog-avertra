import type { User } from '../../generated/prisma/client.js';

export type NewUser = Pick<User, 'email' | 'name' | 'passwordHash'>;
