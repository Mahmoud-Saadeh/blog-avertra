import type { RefreshToken } from '../../generated/prisma/client.js';
import type { NewRefreshToken } from './types/new-refresh-token.type.js';

/**
 * Refresh-token storage. TokenService depends on this contract, never on Prisma;
 * PrismaRefreshTokenRepository implements it.
 */
export abstract class RefreshTokenRepository {
  abstract create(token: NewRefreshToken): Promise<void>;

  abstract findByHash(tokenHash: string): Promise<RefreshToken | null>;

  /**
   * Spends `usedId` and stores its successor, atomically. False when the token
   * was already spent (another request rotated it first): nothing is stored.
   */
  abstract rotate(usedId: string, next: NewRefreshToken, now: Date): Promise<boolean>;

  /** Revokes every live token of a sign-in (all its rotations). */
  abstract revokeFamily(family: string, now: Date): Promise<void>;
}
