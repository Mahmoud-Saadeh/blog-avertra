import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { REFRESH_TOKEN_TTL_MS } from '../auth.constants.js';
import type { AccessTokenClaims } from './interfaces/access-token-claims.interface.js';
import type { AuthTokens } from './interfaces/auth-tokens.interface.js';
import type { NewRefreshToken } from './types/new-refresh-token.type.js';
import { RefreshTokenRepository } from './refresh-token.repository.js';

/**
 * Refresh tokens are random, stored hashed and rotated on every use. A spent one presented
 * again means someone copied it, so its whole sign-in (the family) is revoked.
 */
@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly refreshTokenRepository: RefreshTokenRepository,
  ) {}

  async issue(userId: string, family: string = randomUUID()): Promise<AuthTokens> {
    const { token, record } = newRefreshToken(userId, family);
    await this.refreshTokenRepository.create(record);
    return { accessToken: await this.signAccess(userId), refreshToken: token };
  }

  async rotate(refreshToken: string): Promise<{ userId: string; tokens: AuthTokens }> {
    const now = new Date();
    const stored = await this.refreshTokenRepository.findByHash(sha256(refreshToken));
    if (!stored || stored.expiresAt <= now) throw invalidRefreshToken();

    if (stored.revokedAt) {
      await this.revokeStolenFamily(stored.family, stored.userId, now);
      throw invalidRefreshToken();
    }

    const { token, record } = newRefreshToken(stored.userId, stored.family);
    if (!(await this.refreshTokenRepository.rotate(stored.id, record, now))) {
      // Spent by a concurrent request since we read it: also reuse.
      await this.revokeStolenFamily(stored.family, stored.userId, now);
      throw invalidRefreshToken();
    }

    return {
      userId: stored.userId,
      tokens: { accessToken: await this.signAccess(stored.userId), refreshToken: token },
    };
  }

  async revoke(refreshToken: string): Promise<void> {
    const stored = await this.refreshTokenRepository.findByHash(sha256(refreshToken));
    if (stored) await this.refreshTokenRepository.revokeFamily(stored.family, new Date());
  }

  async verifyAccess(accessToken: string): Promise<string | null> {
    try {
      const { sub } = await this.jwtService.verifyAsync<AccessTokenClaims>(accessToken);
      return typeof sub === 'string' && sub.length > 0 ? sub : null;
    } catch {
      return null;
    }
  }

  private signAccess(userId: string): Promise<string> {
    return this.jwtService.signAsync({ sub: userId } satisfies AccessTokenClaims);
  }

  private async revokeStolenFamily(family: string, userId: string, now: Date) {
    this.logger.warn(`Refresh token reused: revoking sign-in ${family} of user ${userId}`);
    await this.refreshTokenRepository.revokeFamily(family, now);
  }
}

function newRefreshToken(userId: string, family: string) {
  // 256 random bits: a plain SHA-256 is enough to store it (no salt or slow hash needed).
  const token = randomBytes(32).toString('base64url');
  const record: NewRefreshToken = {
    tokenHash: sha256(token),
    family,
    userId,
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  };
  return { token, record };
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function invalidRefreshToken() {
  return new UnauthorizedException({
    message: 'Session expired, please sign in again',
    code: 'INVALID_REFRESH_TOKEN',
  });
}
