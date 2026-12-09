import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { Env } from './config/env.schema.js';
import { setupSwagger } from './swagger.js';

export const API_PREFIX = 'api/v1';

/**
 * App-level HTTP setup in one place. main.ts calls it, and so do tests that
 * boot the app, because Nest's testing module never runs main.ts.
 */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  if (config.get('NODE_ENV', { infer: true }) === 'production') {
    // JSON lines to stdout for the platform to collect; secrets masked in logged objects.
    app.useLogger(
      new ConsoleLogger({
        json: true,
        logLevels: ['log', 'warn', 'error', 'fatal'],
        redact: ['password', 'authorization', 'cookie'],
      }),
    );
  } else {
    // Keep Nest's readable default logger; print what was buffered during startup.
    app.flushLogs();
  }

  // Probes stay at the root so Docker and the load balancer don't depend on the API version.
  app.setGlobalPrefix(API_PREFIX, { exclude: ['health', 'ready'] });

  // Behind the Next.js rewrite (dev) or Caddy (production), so req.ip is the real client.
  app.set('trust proxy', config.get('TRUST_PROXY_HOPS', { infer: true }));

  app.use(helmet());
  app.use(cookieParser());
  app.useBodyParser('json', { limit: '100kb' });

  // Browsers only reach the API through the web origin; credentials allow the auth cookies.
  app.enableCors({
    origin: [config.get('WEB_ORIGIN', { infer: true })],
    credentials: true,
  });

  // CSRF: rejects state-changing requests a browser sends from another site, using
  // Sec-Fetch-Site (Origin/Host as fallback). With SameSite=Lax cookies, this stops
  // a forged POST from riding on the session. The web app's origin is allowed.
  app.enableCsrfProtection({ trustedOrigins: [config.get('WEB_ORIGIN', { infer: true })] });

  // After the global prefix: the document reads it to build the route paths.
  setupSwagger(app, config.get('DOCS_SECRET', { infer: true }));

  // SIGTERM runs onModuleDestroy (closing the database pool) before the process exits.
  app.enableShutdownHooks();

  // Keep idle connections open longer than the reverse proxy does, or it can
  // reuse a connection Node just closed and answer 502. Node's default is 5 s.
  const server = app.getHttpServer();
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000; // must stay above keepAliveTimeout
}
