// First import: loads the repo-root .env before any module reads process.env.
import './config/load-env.js';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.schema.js';
import { API_PREFIX, configureApp } from './configure-app.js';
import { docsPath } from './swagger.js';

async function bootstrap() {
  // Buffered until configureApp picks the logger, so startup lines use the same format.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  configureApp(app);

  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const port = config.get('PORT', { infer: true });
  await app.listen(port, '0.0.0.0');

  Logger.log(`API listening on port ${port} (/${API_PREFIX})`, 'Bootstrap');
  // Only in development: production logs are shipped elsewhere and must not carry the secret.
  if (config.get('NODE_ENV', { infer: true }) === 'development') {
    const docsUrl = `http://localhost:${port}/${docsPath(config.get('DOCS_SECRET', { infer: true }))}`;
    Logger.log(`API docs: ${docsUrl}`, 'Bootstrap');
  }
}
await bootstrap();
