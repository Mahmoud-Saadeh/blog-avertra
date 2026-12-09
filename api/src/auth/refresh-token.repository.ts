import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { RefreshToken } from '../generated/prisma/client.js';
import type { NewRefreshToken } from './interfaces/new-refresh-token.interface.js';

@Injectable()
export class RefreshTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(token: NewRefreshToken): Promise<void> {
    await this.prisma.refreshToken.create({ data: token });
  }

  findByHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.prisma.refreshToken.findUnique({ where: { tokenHash } });
  }

  /**
   * Spends `usedId` and stores its successor, in one transaction. False when the
   * token was already spent (another request rotated it first): nothing is stored.
   */
  rotate(usedId: string, next: NewRefreshToken, now: Date): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      // The `revokedAt: null` condition makes this the single winner under concurrency.
      const { count } = await tx.refreshToken.updateMany({
        where: { id: usedId, revokedAt: null },
        data: { revokedAt: now },
      });
      if (count === 0) return false;
      await tx.refreshToken.create({ data: next });
      return true;
    });
  }

  async revokeFamily(family: string, now: Date): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { family, revokedAt: null },
      data: { revokedAt: now },
    });
  }
}
