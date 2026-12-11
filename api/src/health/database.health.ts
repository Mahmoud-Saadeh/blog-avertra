import { Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class DatabaseHealthIndicator {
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
        .withTimeout(1_000)
    );
  }
}
