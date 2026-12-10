import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryRefreshTokenRepository } from '../../../test/in-memory-refresh-token.repository.js';
import { TokenService } from './token.service.js';

describe('TokenService', () => {
  let refreshTokenRepository: InMemoryRefreshTokenRepository;
  let tokenService: TokenService;

  beforeEach(() => {
    refreshTokenRepository = new InMemoryRefreshTokenRepository();
    const jwt = new JwtService({
      secret: 'test-jwt-secret-0123456789abcdefghijkl',
      signOptions: { algorithm: 'HS256', expiresIn: 900 },
      verifyOptions: { algorithms: ['HS256'] },
    });
    tokenService = new TokenService(jwt, refreshTokenRepository);
    vi.spyOn(tokenService['logger'], 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rotates a refresh token into a new pair, storing only hashes', async () => {
    const first = await tokenService.issue('user-1');
    const { userId, tokens: next } = await tokenService.rotate(first.refreshToken);

    expect(userId).toBe('user-1');
    expect(next.refreshToken).not.toBe(first.refreshToken);
    expect(await tokenService.verifyAccess(next.accessToken)).toBe('user-1');
    expect(JSON.stringify(refreshTokenRepository.rows)).not.toContain(first.refreshToken);
  });

  it('revokes the whole sign-in when a spent refresh token is reused (theft)', async () => {
    const first = await tokenService.issue('user-1');
    const { tokens: second } = await tokenService.rotate(first.refreshToken);

    // The first token is replayed: it fails, and so does the legitimate newer one.
    await expect(tokenService.rotate(first.refreshToken)).rejects.toThrow(UnauthorizedException);
    await expect(tokenService.rotate(second.refreshToken)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects an expired refresh token', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-09T12:00:00.000Z') });
    const { refreshToken } = await tokenService.issue('user-1');
    vi.setSystemTime(new Date('2026-12-16T12:00:00.000Z')); // 7 days later
    await expect(tokenService.rotate(refreshToken)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects an access token signed with another secret', async () => {
    const forged = await new JwtService({
      secret: 'another-secret-0123456789abcdefghij',
    }).signAsync({ sub: 'user-1' });
    expect(await tokenService.verifyAccess(forged)).toBeNull();
  });
});
