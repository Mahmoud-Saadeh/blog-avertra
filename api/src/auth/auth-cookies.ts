import { Injectable } from '@nestjs/common';
import { SESSION_HINT_COOKIE } from '@blog/shared';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import type { Env } from '../config/env.schema.js';
import {
  ACCESS_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
  REFRESH_TOKEN_TTL_MS,
} from './auth.constants.js';
import type { AuthTokens } from './tokens/interfaces/auth-tokens.interface.js';

/** The one place that knows the auth cookies' names and flags. */
@Injectable()
export class AuthCookies {
  private readonly base: CookieOptions;

  constructor(configService: ConfigService<Env, true>) {
    this.base = {
      // Not readable from JavaScript, so an XSS bug can't steal the tokens.
      httpOnly: true,
      // Not sent on cross-site POSTs (first CSRF defence; app.enableCsrfProtection is the second).
      sameSite: 'lax',
      // HTTPS only in production; local development runs on plain http://localhost.
      secure: configService.get('NODE_ENV', { infer: true }) === 'production',
    };
  }

  set(res: Response, tokens: AuthTokens): void {
    res.cookie(ACCESS_COOKIE, tokens.accessToken, {
      ...this.base,
      path: '/',
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
    });
    res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
      ...this.base,
      path: REFRESH_COOKIE_PATH,
      maxAge: REFRESH_TOKEN_TTL_MS,
    });
    // No credential, only "a session exists", so it may be readable from JavaScript: the web
    // app checks it in the browser (pages stay static) and in proxy.ts (redirects).
    res.cookie(SESSION_HINT_COOKIE, '1', {
      ...this.base,
      httpOnly: false,
      path: '/',
      maxAge: REFRESH_TOKEN_TTL_MS,
    });
  }

  clear(res: Response): void {
    // Same path and flags as when set, or the browser keeps the cookie.
    res.clearCookie(ACCESS_COOKIE, { ...this.base, path: '/' });
    res.clearCookie(REFRESH_COOKIE, { ...this.base, path: REFRESH_COOKIE_PATH });
    res.clearCookie(SESSION_HINT_COOKIE, { ...this.base, httpOnly: false, path: '/' });
  }

  accessToken(req: Request): string | undefined {
    return readCookie(req, ACCESS_COOKIE);
  }

  refreshToken(req: Request): string | undefined {
    return readCookie(req, REFRESH_COOKIE);
  }
}

function readCookie(req: Request, name: string): string | undefined {
  const value: unknown = req.cookies?.[name];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
