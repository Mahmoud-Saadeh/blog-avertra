import {
  StandardSchemaSerializerInterceptor,
  StandardSchemaValidationPipe,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { makeUser, testEnv } from '../../test/factories.js';
import { HttpExceptionFilter } from '../common/http-exception.filter.js';
import { configureApp } from '../configure-app.js';
import { RateLimitModule } from '../rate-limit/rate-limit.module.js';
import { UsersService } from '../users/users.service.js';
import { AuthCookies } from './auth-cookies.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RefreshTokenRepository } from './tokens/refresh-token.repository.js';
import { TokenService } from './tokens/token.service.js';

const user = makeUser();
const pair = { accessToken: 'new-access', refreshToken: 'new-refresh' };
const credentials = { email: 'ada@example.com', password: 'secret123' };

// The real controller, guards, cookies, tokens, rate limiter, CSRF protection and
// error filter; only the auth rules and the database are faked.
describe('Auth HTTP layer', () => {
  const authService = { register: vi.fn(), login: vi.fn(), refresh: vi.fn(), logout: vi.fn() };
  const usersService = { findById: vi.fn() };
  let app: NestExpressApplication;
  let http: App;
  let jwtService: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: testEnv.JWT_ACCESS_SECRET,
          signOptions: { algorithm: 'HS256', expiresIn: 900 },
          verifyOptions: { algorithms: ['HS256'] },
        }),
        RateLimitModule,
      ],
      controllers: [AuthController],
      providers: [
        { provide: ConfigService, useValue: new ConfigService(testEnv) },
        { provide: AuthService, useValue: authService },
        { provide: UsersService, useValue: usersService },
        { provide: RefreshTokenRepository, useValue: {} },
        TokenService,
        AuthCookies,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
        { provide: APP_INTERCEPTOR, useClass: StandardSchemaSerializerInterceptor },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
      ],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    configureApp(app);
    await app.init();
    http = app.getHttpServer();
    jwtService = app.get(JwtService);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('login answers 200 and sets HttpOnly, SameSite=Lax session cookies', async () => {
    authService.login.mockResolvedValue({
      user: { ...user, passwordHash: 'scrypt$secret' },
      tokens: pair,
    });

    const res = await request(http).post('/api/v1/auth/login').send(credentials).expect(200);

    const [access, refresh, hint] = res.headers['set-cookie'] as unknown as string[];
    expect(access).toMatch(/^access_token=new-access;.*Path=\/;.*HttpOnly;.*SameSite=Lax/);
    // The refresh cookie is only ever sent back to the auth routes.
    expect(refresh).toMatch(/^refresh_token=new-refresh;.*Path=\/api\/v1\/auth;.*HttpOnly/);
    // The session hint: no token in it, sent on every path, readable by the web app.
    expect(hint).toMatch(/^has_session=1;.*Path=\//);
    expect(hint).not.toMatch(/HttpOnly/);
    // The response schema lets only the public fields through, dates as ISO strings.
    expect(res.body).toEqual({
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    });
  });

  it('rejects a cross-site POST (CSRF)', async () => {
    await request(http)
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil.example')
      .set('Sec-Fetch-Site', 'cross-site')
      .send(credentials)
      .expect(403);
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('protected routes answer 401 without a session', async () => {
    const res = await request(http).get('/api/v1/auth/me').expect(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('a valid token of a deleted account is rejected (the user is loaded on every request)', async () => {
    usersService.findById.mockResolvedValue(null);
    const token = await jwtService.signAsync({ sub: user.id });
    await request(http).get('/api/v1/auth/me').set('Cookie', `access_token=${token}`).expect(401);
  });

  it('allows 10 sign-in attempts a minute, then answers 429', async () => {
    authService.login.mockRejectedValue(new UnauthorizedException());
    // Its own client IP (via the trusted proxy header), so earlier tests' requests don't count.
    const attempt = () =>
      request(http)
        .post('/api/v1/auth/login')
        .set('X-Forwarded-For', '203.0.113.7')
        .send(credentials);
    for (let i = 0; i < 10; i++) await attempt().expect(401);
    await attempt().expect(429);
  });
});
