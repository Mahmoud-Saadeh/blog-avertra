import type { UserRecord } from '../types/user-record.type.js';

/** What a sign-in check needs: the user and the stored hash, kept apart. */
export interface UserCredentials {
  user: UserRecord;
  passwordHash: string;
}
