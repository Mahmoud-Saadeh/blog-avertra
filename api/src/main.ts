// First: loads the root .env before anything reads process.env.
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
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  configureApp(app);

  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const port = config.get('PORT', { infer: true });
  await app.listen(port, '0.0.0.0');

  Logger.log(`API listening on port ${port} (/${API_PREFIX})`, 'Bootstrap');
  // The link contains the docs secret: development only.
  if (config.get('NODE_ENV', { infer: true }) === 'development') {
    const docsUrl = `http://localhost:${port}/${docsPath(config.get('DOCS_SECRET', { infer: true }))}`;
    Logger.log(`API docs: ${docsUrl}`, 'Bootstrap');
  }
}
await bootstrap();
