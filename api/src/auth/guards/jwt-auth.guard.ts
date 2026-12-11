import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { UsersService } from '../../users/users.service.js';
import { AuthCookies } from '../auth-cookies.js';
import { PUBLIC_KEY } from '../decorators/public.decorator.js';
import { TokenService } from '../tokens/token.service.js';

/**
 * Every route needs a signed-in user unless @Public(). The user is loaded on every request,
 * so a deleted account loses access at once, not when its token expires.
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
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.cookies.accessToken(request);
    if (!token) {
      throw new UnauthorizedException({ message: 'Not signed in', code: 'UNAUTHENTICATED' });
    }

    const userId = await this.tokenService.verifyAccess(token);
    const user = userId ? await this.usersService.findById(userId) : null;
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
}
