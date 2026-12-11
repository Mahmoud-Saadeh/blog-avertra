import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { DatabaseHealthIndicator } from './database.health.js';
import { HealthController } from './health.controller.js';

@Module({
  // On SIGTERM, /ready fails for 2 s before shutdown, so traffic drains first.
  imports: [TerminusModule.forRoot({ gracefulShutdownTimeoutMs: 2_000 })],
  controllers: [HealthController],
  providers: [DatabaseHealthIndicator],
})
export class HealthModule {}
