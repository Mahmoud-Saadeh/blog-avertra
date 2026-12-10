import type { UserCredentials } from './interfaces/user-credentials.interface.js';
import type { NewUser } from './types/new-user.type.js';
import type { UserRecord } from './types/user-record.type.js';

/**
 * Users data access. The service depends on this contract, never on Prisma;
 * PrismaUsersRepository implements it.
 */
export abstract class UsersRepository {
  /** Throws a unique violation (isUniqueViolation) when the email is taken. */
  abstract create(user: NewUser): Promise<UserRecord>;

  abstract findById(id: string): Promise<UserRecord | null>;

  /** The only way to read a password hash: for checking a sign-in, nothing else. */
  abstract findCredentials(email: string): Promise<UserCredentials | null>;
}
