import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RefreshToken } from '../generated/prisma/client.js';
import type { NewRefreshToken } from './interfaces/new-refresh-token.interface.js';
import type { RefreshTokenRepository } from './refresh-token.repository.js';
import { TokenService } from './token.service.js';

/** Behaves like the Prisma repository, in memory. */
class FakeRefreshTokens {
  rows: RefreshToken[] = [];

  async create(token: NewRefreshToken) {
    this.rows.push({
      ...token,
      id: `rt-${this.rows.length + 1}`,
      revokedAt: null,
      createdAt: new Date(),
    });
  }

  async findByHash(tokenHash: string) {
    return this.rows.find((row) => row.tokenHash === tokenHash) ?? null;
  }

  async rotate(usedId: string, next: NewRefreshToken, now: Date) {
    const used = this.rows.find((row) => row.id === usedId);
    if (!used || used.revokedAt) return false;
    used.revokedAt = now;
    await this.create(next);
    return true;
  }

  async revokeFamily(family: string, now: Date) {
    for (const row of this.rows) if (row.family === family && !row.revokedAt) row.revokedAt = now;
  }
}

describe('TokenService', () => {
  let store: FakeRefreshTokens;
  let tokens: TokenService;

  beforeEach(() => {
    store = new FakeRefreshTokens();
    const jwt = new JwtService({
      secret: 'test-jwt-secret-0123456789abcdefghijkl',
      signOptions: { algorithm: 'HS256', expiresIn: 900 },
      verifyOptions: { algorithms: ['HS256'] },
    });
    tokens = new TokenService(jwt, store as unknown as RefreshTokenRepository);
    vi.spyOn(tokens['logger'], 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rotates a refresh token into a new pair, storing only hashes', async () => {
    const first = await tokens.issue('user-1');
    const { userId, tokens: next } = await tokens.rotate(first.refreshToken);

    expect(userId).toBe('user-1');
    expect(next.refreshToken).not.toBe(first.refreshToken);
    expect(await tokens.verifyAccess(next.accessToken)).toBe('user-1');
    expect(JSON.stringify(store.rows)).not.toContain(first.refreshToken);
  });

  it('revokes the whole sign-in when a spent refresh token is reused (theft)', async () => {
    const first = await tokens.issue('user-1');
    const { tokens: second } = await tokens.rotate(first.refreshToken);

    // The first token is replayed: it fails, and so does the legitimate newer one.
    await expect(tokens.rotate(first.refreshToken)).rejects.toThrow(UnauthorizedException);
    await expect(tokens.rotate(second.refreshToken)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects an expired refresh token', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-09T12:00:00.000Z') });
    const { refreshToken } = await tokens.issue('user-1');
    vi.setSystemTime(new Date('2026-12-16T12:00:00.000Z')); // 7 days later
    await expect(tokens.rotate(refreshToken)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects an access token signed with another secret', async () => {
    const forged = await new JwtService({
      secret: 'another-secret-0123456789abcdefghij',
    }).signAsync({ sub: 'user-1' });
    expect(await tokens.verifyAccess(forged)).toBeNull();
  });
});
