import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import type { Env } from '../config/env.schema.js';
import { UsersModule } from '../users/users.module.js';
import { AuthCookies } from './auth-cookies.js';
import { AuthController } from './auth.controller.js';
import { ACCESS_TOKEN_TTL_SECONDS } from './auth.constants.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { PasswordHasher } from './password-hasher.js';
import { PrismaRefreshTokenRepository } from './tokens/prisma-refresh-token.repository.js';
import { RefreshTokenRepository } from './tokens/refresh-token.repository.js';
import { TokenService } from './tokens/token.service.js';

@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
        // Pin the algorithm both ways: a token can't pick a weaker one (or "none").
        signOptions: { algorithm: 'HS256', expiresIn: ACCESS_TOKEN_TTL_SECONDS },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenService,
    PasswordHasher,
    { provide: RefreshTokenRepository, useClass: PrismaRefreshTokenRepository },
    AuthCookies,
    // Every route requires a signed-in user unless @Public(). Global guards run in
    // module import order: AuthModule comes before RateLimitModule in AppModule,
    // so the throttler already knows the user.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AuthModule {}
