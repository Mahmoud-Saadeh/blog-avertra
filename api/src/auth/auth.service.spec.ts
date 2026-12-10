import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeUser } from '../../test/factories.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import { PasswordHasher } from './password-hasher.js';
import { TokenService } from './tokens/token.service.js';

describe('AuthService', () => {
  const usersService = { create: vi.fn(), findById: vi.fn(), findCredentials: vi.fn() };
  const hasher = { hash: vi.fn(), verify: vi.fn() };
  const tokenService = { issue: vi.fn(), rotate: vi.fn(), revoke: vi.fn() };
  const user = makeUser();
  let authService: AuthService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: PasswordHasher, useValue: hasher },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();
    authService = moduleRef.get(AuthService);
  });

  it('stores the password hash, never the password', async () => {
    hasher.hash.mockResolvedValue('scrypt$hash');
    usersService.create.mockResolvedValue(user);

    await authService.register({ name: 'Ada', email: 'ada@example.com', password: 'secret123' });

    expect(usersService.create).toHaveBeenCalledWith({
      name: 'Ada',
      email: 'ada@example.com',
      passwordHash: 'scrypt$hash',
    });
  });

  it('answers an unknown email exactly like a wrong password, after checking a hash', async () => {
    const input = { email: 'ada@example.com', password: 'secret123' };
    hasher.verify.mockResolvedValue(false);

    usersService.findCredentials.mockResolvedValueOnce({ user, passwordHash: 'stored' });
    const wrongPassword = await authService.login(input).catch((error: unknown) => error);
    usersService.findCredentials.mockResolvedValueOnce(null);
    const unknownEmail = await authService.login(input).catch((error: unknown) => error);

    expect(wrongPassword).toBeInstanceOf(UnauthorizedException);
    expect((unknownEmail as UnauthorizedException).getResponse()).toEqual(
      (wrongPassword as UnauthorizedException).getResponse(),
    );
    // The unknown email still ran the (dummy) hash check, so timing reveals nothing.
    expect(hasher.verify).toHaveBeenLastCalledWith('secret123', undefined);
    expect(tokenService.issue).not.toHaveBeenCalled();
  });
});
