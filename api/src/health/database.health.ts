import { Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class DatabaseHealthIndicator {
  // The check's name in /ready ("database": { "status": "up" }). It lives here,
  // next to the check, because this indicator can only ever check this one client.
  private static readonly KEY = 'database';

  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly prismaService: PrismaService,
  ) {}

  isHealthy() {
    return (
      this.healthIndicatorService
        .check(DatabaseHealthIndicator.KEY)
        // Return nothing: attempt() copies its result into the response body.
        .attempt(async () => {
          await this.prismaService.$queryRaw`SELECT 1`;
        })
        // A hung database must fail the probe, not hang it.
        .withTimeout(1_000)
    );
  }
}
