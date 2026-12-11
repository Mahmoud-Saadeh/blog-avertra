import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeUser, testEnv } from '../../../test/factories.js';
import { InMemoryRefreshTokenRepository } from '../../../test/in-memory-refresh-token.repository.js';
import type { UsersService } from '../../users/users.service.js';
import { AuthCookies } from '../auth-cookies.js';
import { Public } from '../decorators/public.decorator.js';
import { TokenService } from '../tokens/token.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

class Routes {
  @Public()
  open(this: void) {}

  closed(this: void) {}
}

function contextFor(handler: () => void, cookies: Record<string, string> = {}) {
  const request = { cookies } as Request;
  const context = {
    getHandler: () => handler,
    getClass: () => Routes,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { context, request };
}

describe('JwtAuthGuard', () => {
  const user = makeUser();
  const usersService = { findById: vi.fn() };
  const jwtService = new JwtService({
    secret: testEnv.JWT_ACCESS_SECRET,
    signOptions: { algorithm: 'HS256', expiresIn: 900 },
    verifyOptions: { algorithms: ['HS256'] },
  });
  const guard = new JwtAuthGuard(
    new Reflector(),
    new AuthCookies(new ConfigService(testEnv)),
    new TokenService(jwtService, new InMemoryRefreshTokenRepository()),
    usersService as unknown as UsersService,
  );

  beforeEach(() => {
    usersService.findById.mockReset();
  });

  it('lets @Public() routes through without a session', async () => {
    const { context } = contextFor(Routes.prototype.open);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('loads the user of a valid token and attaches it to the request', async () => {
    usersService.findById.mockResolvedValue(user);
    const token = await jwtService.signAsync({ sub: user.id });
    const { context, request } = contextFor(Routes.prototype.closed, { access_token: token });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(usersService.findById).toHaveBeenCalledWith(user.id);
    expect(request.user).toEqual(user);
  });

  it.each([
    [
      'signed with another key',
      () =>
        new JwtService({ secret: 'another-secret-0123456789abcdefghij' }).signAsync({
          sub: user.id,
        }),
    ],
    ['that has expired', () => jwtService.signAsync({ sub: user.id }, { expiresIn: -1 })],
  ])('rejects a token %s with 401, without a database lookup', async (_, sign) => {
    const { context } = contextFor(Routes.prototype.closed, { access_token: await sign() });

    const error = await guard.canActivate(context).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(UnauthorizedException);
    expect((error as UnauthorizedException).getResponse()).toMatchObject({
      code: 'INVALID_ACCESS_TOKEN',
    });
    expect(usersService.findById).not.toHaveBeenCalled();
  });
});
