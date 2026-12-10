import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { RefreshToken } from '../../generated/prisma/client.js';
import { RefreshTokenRepository } from './refresh-token.repository.js';
import type { NewRefreshToken } from './types/new-refresh-token.type.js';

@Injectable()
export class PrismaRefreshTokenRepository extends RefreshTokenRepository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  async create(token: NewRefreshToken): Promise<void> {
    await this.prismaService.refreshToken.create({ data: token });
  }

  findByHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.prismaService.refreshToken.findUnique({ where: { tokenHash } });
  }

  rotate(usedId: string, next: NewRefreshToken, now: Date): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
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
    await this.prismaService.refreshToken.updateMany({
      where: { family, revokedAt: null },
      data: { revokedAt: now },
    });
  }
}
