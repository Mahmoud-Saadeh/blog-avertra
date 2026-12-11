import type { UserCredentials } from './interfaces/user-credentials.interface.js';
import type { NewUser } from './types/new-user.type.js';
import type { UserRecord } from './types/user-record.type.js';

export abstract class UsersRepository {
  /** Throws a unique violation when the email is taken. */
  abstract create(user: NewUser): Promise<UserRecord>;

  abstract findById(id: string): Promise<UserRecord | null>;

  /** The only read that returns a password hash. */
  abstract findCredentials(email: string): Promise<UserCredentials | null>;
}
