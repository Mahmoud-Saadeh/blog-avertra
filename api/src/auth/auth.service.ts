import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { LoginInput, RegisterInput } from '@blog/shared';
import { UsersService } from '../users/users.service.js';
import type { SignedIn } from './interfaces/signed-in.interface.js';
import { PasswordHasher } from './password-hasher.js';
import { TokenService } from './tokens/token.service.js';

/** Sign-up, sign-in and session renewal rules. Knows nothing about HTTP or cookies. */
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly hasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  /** 409 EMAIL_TAKEN when the email is registered. */
  async register(input: RegisterInput): Promise<SignedIn> {
    const user = await this.usersService.create({
      email: input.email,
      name: input.name,
      passwordHash: await this.hasher.hash(input.password),
    });
    return { user, tokens: await this.tokenService.issue(user.id) };
  }

  /** Same 401 for an unknown email and a wrong password, after the same amount of work. */
  async login(input: LoginInput): Promise<SignedIn> {
    const found = await this.usersService.findCredentials(input.email);
    // Always run the hash check (a dummy one for unknown emails) before deciding:
    // returning early would let response times reveal which emails are registered.
    const valid = await this.hasher.verify(input.password, found?.passwordHash);
    if (!found || !valid) {
      throw new UnauthorizedException({
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS',
      });
    }
    return { user: found.user, tokens: await this.tokenService.issue(found.user.id) };
  }

  /** Rotates the refresh token. 401 if it's missing, expired, reused, or its user is gone. */
  async refresh(refreshToken: string | undefined): Promise<SignedIn> {
    if (!refreshToken) {
      throw new UnauthorizedException({ message: 'Not signed in', code: 'UNAUTHENTICATED' });
    }
    const { userId, tokens } = await this.tokenService.rotate(refreshToken);
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException({ message: 'Not signed in', code: 'UNAUTHENTICATED' });
    }
    return { user, tokens };
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (refreshToken) await this.tokenService.revoke(refreshToken);
  }
}
