import type { RefreshToken } from '../src/generated/prisma/client.js';
import { RefreshTokenRepository } from '../src/auth/tokens/refresh-token.repository.js';
import type { NewRefreshToken } from '../src/auth/tokens/types/new-refresh-token.type.js';

/** The same contract as PrismaRefreshTokenRepository, kept in memory for unit tests. */
export class InMemoryRefreshTokenRepository extends RefreshTokenRepository {
  readonly rows: RefreshToken[] = [];

  async create(token: NewRefreshToken): Promise<void> {
    this.rows.push({
      ...token,
      id: `rt-${this.rows.length + 1}`,
      revokedAt: null,
      createdAt: new Date(),
    });
  }

  async findByHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.rows.find((row) => row.tokenHash === tokenHash) ?? null;
  }

  async rotate(usedId: string, next: NewRefreshToken, now: Date): Promise<boolean> {
    const used = this.rows.find((row) => row.id === usedId);
    if (!used || used.revokedAt) return false;
    used.revokedAt = now;
    await this.create(next);
    return true;
  }

  async revokeFamily(family: string, now: Date): Promise<void> {
    for (const row of this.rows) if (row.family === family && !row.revokedAt) row.revokedAt = now;
  }
}
