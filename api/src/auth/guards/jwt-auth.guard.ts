import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { UserRecord } from '../../users/types/user-record.type.js';
import { UsersService } from '../../users/users.service.js';
import { AuthCookies } from '../auth-cookies.js';
import type { PublicOptions } from '../interfaces/public-options.interface.js';
import { PUBLIC_KEY } from '../decorators/public.decorator.js';
import { TokenService } from '../tokens/token.service.js';

/**
 * Global guard (APP_GUARD): every route needs a signed-in user unless @Public().
 * Loads the user from the database on every request, so a deleted account loses
 * access at once instead of when its token expires.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly cookies: AuthCookies,
    private readonly tokenService: TokenService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<PublicOptions | undefined>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic && !isPublic.optionalUser) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.cookies.accessToken(request);

    if (isPublic?.optionalUser) {
      // A bad or expired token on an optional route just means "anonymous".
      request.user = token ? await this.userFrom(token) : null;
      return true;
    }

    if (!token) {
      throw new UnauthorizedException({ message: 'Not signed in', code: 'UNAUTHENTICATED' });
    }
    const user = await this.userFrom(token);
    if (!user) {
      // Expired, tampered with, or the account is gone. The client refreshes and retries once.
      throw new UnauthorizedException({
        message: 'Session expired or invalid',
        code: 'INVALID_ACCESS_TOKEN',
      });
    }
    request.user = user;
    return true;
  }

  private async userFrom(token: string): Promise<UserRecord | null> {
    const userId = await this.tokenService.verifyAccess(token);
    return userId ? this.usersService.findById(userId) : null;
  }
}
