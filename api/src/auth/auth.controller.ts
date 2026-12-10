import { Body, Controller, Get, HttpCode, Post, Req, Res, SerializeOptions } from '@nestjs/common';
import {
  type LoginInput,
  loginSchema,
  publicUserSchema,
  type RegisterInput,
  registerSchema,
} from '@blog/shared';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { UserRecord } from '../users/types/user-record.type.js';
import { AuthCookies } from './auth-cookies.js';
import { AuthService } from './auth.service.js';
import { ACCESS_COOKIE } from './auth.constants.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';

// Guessing passwords or refresh tokens: 10 attempts a minute per client.
const AUTH_ATTEMPTS = { default: { limit: 10, ttl: 60_000 } };

// Every response body here is the signed-in user, in its public shape.
@SerializeOptions({ schema: publicUserSchema })
@ApiTags('auth')
@ApiTooManyRequestsResponse({ description: 'Too many attempts; see Retry-After' })
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly cookies: AuthCookies,
  ) {}

  @Post('register')
  @Public()
  @Throttle(AUTH_ATTEMPTS)
  @ApiCreatedResponse({ description: 'Signed up and signed in: sets the session cookies' })
  @ApiConflictResponse({ description: 'EMAIL_TAKEN' })
  async register(
    @Body({ schema: registerSchema }) body: RegisterInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserRecord> {
    const { user, tokens } = await this.authService.register(body);
    this.cookies.set(res, tokens);
    return user;
  }

  @Post('login')
  @HttpCode(200)
  @Public()
  @Throttle(AUTH_ATTEMPTS)
  @ApiOkResponse({ description: 'Signed in: sets the session cookies' })
  @ApiUnauthorizedResponse({ description: 'INVALID_CREDENTIALS (same for unknown email)' })
  async login(
    @Body({ schema: loginSchema }) body: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserRecord> {
    const { user, tokens } = await this.authService.login(body);
    this.cookies.set(res, tokens);
    return user;
  }

  /** Called by the web app when a request answers 401: swaps the refresh token for a new pair. */
  @Post('refresh')
  @HttpCode(200)
  @Public()
  @Throttle(AUTH_ATTEMPTS)
  @ApiOkResponse({ description: 'New session cookies (the refresh token rotates)' })
  @ApiUnauthorizedResponse({ description: 'Missing, expired or reused refresh token' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const { user, tokens } = await this.authService.refresh(this.cookies.refreshToken(req));
      this.cookies.set(res, tokens);
      return user;
    } catch (error) {
      // A dead refresh token is useless: drop both cookies so the client stops retrying.
      this.cookies.clear(res);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(204)
  @Public()
  @ApiNoContentResponse({ description: 'Signed out (also when already signed out)' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.authService.logout(this.cookies.refreshToken(req));
    this.cookies.clear(res);
  }

  @Get('me')
  @ApiCookieAuth(ACCESS_COOKIE)
  @ApiOkResponse({ description: 'The signed-in user' })
  @ApiUnauthorizedResponse({ description: 'Not signed in or the session expired' })
  me(@CurrentUser() user: UserRecord): UserRecord {
    return user;
  }
}
