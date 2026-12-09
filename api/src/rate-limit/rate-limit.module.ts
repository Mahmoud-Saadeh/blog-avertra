import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * 100 requests a minute per client by default; the auth routes tighten it.
 * Imported after AuthModule: global guards run in import order, so request.user
 * is already set here and signed-in users are counted per account, not per IP
 * (people behind one office NAT don't share a budget).
 */
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
      // Typed loosely by the package (Record<string, any>); it is Express's request.
      getTracker: (req) => {
        const { user, ip } = req as Request;
        return user ? `user:${user.id}` : `ip:${ip}`;
      },
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule {}
