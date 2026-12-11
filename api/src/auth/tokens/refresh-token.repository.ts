import type { RefreshToken } from '../../generated/prisma/client.js';
import type { NewRefreshToken } from './types/new-refresh-token.type.js';

export abstract class RefreshTokenRepository {
  abstract create(token: NewRefreshToken): Promise<void>;

  abstract findByHash(tokenHash: string): Promise<RefreshToken | null>;

  /** Spends `usedId` and stores its successor atomically; false if it was already spent. */
  abstract rotate(usedId: string, next: NewRefreshToken, now: Date): Promise<boolean>;

  abstract revokeFamily(family: string, now: Date): Promise<void>;
}
