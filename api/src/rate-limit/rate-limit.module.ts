import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * 100 requests a minute per client; the auth routes allow fewer. Runs after JwtAuthGuard,
 * so signed-in users are counted per account rather than per IP.
 */
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
      getTracker: (req) => {
        const { user, ip } = req as Request;
        return user ? `user:${user.id}` : `ip:${ip}`;
      },
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule {}
