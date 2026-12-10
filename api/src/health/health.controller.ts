import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { HealthCheck, HealthCheckService, type HealthCheckResult } from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';
import { DatabaseHealthIndicator } from './database.health.js';

// Outside the /api/v1 prefix (see configureApp), so probes don't depend on the API version.
// Probes need no session and must never be rate limited (Docker and Caddy call them often).
@Public()
@SkipThrottle()
@ApiTags('health')
@Controller()
export class HealthController {
  constructor(
    private readonly healthCheckService: HealthCheckService,
    private readonly database: DatabaseHealthIndicator,
  ) {}

  /** Liveness: the process is up. Never touches dependencies: restarting doesn't fix a database. */
  @Get('health')
  @ApiOperation({ summary: 'Liveness: the process is up (no dependency checks)' })
  @ApiOkResponse({ description: '{ "status": "ok" }' })
  live() {
    return { status: 'ok' };
  }

  /** Readiness: the API can serve requests. 503 while the database is unreachable or during shutdown. */
  @Get('ready')
  // Terminus would document its own 503 body; ours goes through the exception filter.
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOperation({ summary: 'Readiness: the API can serve requests (database reachable)' })
  @ApiOkResponse({ description: 'All checks are up' })
  @ApiServiceUnavailableResponse({
    description: 'A check is down or the app is shutting down; details name the failed checks',
  })
  async ready() {
    try {
      return await this.healthCheckService.check([() => this.database.isHealthy()]);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw notReady(error.getResponse() as HealthCheckResult);
      }
      throw error;
    }
  }
}

// Keeps the standard error shape but says which check failed ("database: down").
// Only check names and statuses: driver messages can contain hosts or credentials.
function notReady(result: HealthCheckResult): ServiceUnavailableException {
  const failed = Object.entries(result.error ?? {}).map(
    ([name, check]) => `${name}: ${check?.status ?? 'down'}`,
  );
  return new ServiceUnavailableException({
    message: result.status === 'shutting_down' ? 'Shutting down' : 'Not ready',
    code: 'NOT_READY',
    details: failed,
  });
}
