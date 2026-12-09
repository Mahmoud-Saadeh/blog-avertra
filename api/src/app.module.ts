import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AuthModule } from './auth/auth.module.js';
import { HttpExceptionFilter } from './common/http-exception.filter.js';
import { ConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { RateLimitModule } from './rate-limit/rate-limit.module.js';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    // Order matters: global guards run in import order. Authentication first, so
    // the rate limiter can count signed-in users per account.
    AuthModule,
    RateLimitModule,
    HealthModule,
  ],
  providers: [
    // Registered as providers (not app.useGlobal*) so they get DI and apply in
    // tests that build the app from AppModule too.
    // Validates @Body({ schema }), @Query({ schema }) and @Param(name, { schema }) with zod.
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
