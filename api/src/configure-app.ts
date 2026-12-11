import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { Env } from './config/env.schema.js';
import { setupSwagger } from './swagger.js';

export const API_PREFIX = 'api/v1';

/** App-level HTTP setup, shared by main.ts and tests (the testing module never runs main.ts). */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  if (config.get('NODE_ENV', { infer: true }) === 'production') {
    app.useLogger(
      new ConsoleLogger({
        json: true,
        logLevels: ['log', 'warn', 'error', 'fatal'],
        redact: ['password', 'authorization', 'cookie'],
      }),
    );
  } else {
    app.flushLogs();
  }

  // Probes stay outside the versioned prefix.
  app.setGlobalPrefix(API_PREFIX, { exclude: ['health', 'ready'] });

  // One hop: the web app's /api rewrite, which forwards X-Forwarded-For as is.
  // In Docker, Caddy in front of the web app sets that header to the client's address.
  app.set('trust proxy', config.get('TRUST_PROXY_HOPS', { infer: true }));

  app.use(helmet());
  app.use(cookieParser());
  app.useBodyParser('json', { limit: '100kb' });

  app.enableCors({
    origin: [config.get('WEB_ORIGIN', { infer: true })],
    credentials: true,
  });

  // Fetch Metadata CSRF check (Sec-Fetch-Site, with Origin as fallback).
  app.enableCsrfProtection({ trustedOrigins: [config.get('WEB_ORIGIN', { infer: true })] });

  // After setGlobalPrefix: the document reads it.
  setupSwagger(app, config.get('DOCS_SECRET', { infer: true }));

  app.enableShutdownHooks();

  // Outlive the proxy's idle connections, or it may reuse one Node closed (a 502).
  const server = app.getHttpServer();
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000; // must stay above keepAliveTimeout
}
