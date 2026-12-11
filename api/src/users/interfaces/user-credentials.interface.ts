import type { UserRecord } from '../types/user-record.type.js';

export interface UserCredentials {
  user: UserRecord;
  passwordHash: string;
}
