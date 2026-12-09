import type { UserRecord } from '../../users/types/user-record.type.js';
import type { AuthTokens } from './auth-tokens.interface.js';

export interface SignedIn {
  user: UserRecord;
  tokens: AuthTokens;
}
