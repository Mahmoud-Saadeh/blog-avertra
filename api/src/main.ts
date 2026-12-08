// First import: loads the repo-root .env before any module reads process.env.
import './config/load-env.js';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.schema.js';
import { API_PREFIX, configureApp } from './configure-app.js';

async function bootstrap() {
  // Buffered until configureApp picks the logger, so startup lines use the same format.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  configureApp(app);

  const port = app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true });
  await app.listen(port, '0.0.0.0');
  Logger.log(`API listening on port ${port} (/${API_PREFIX})`, 'Bootstrap');
}
await bootstrap();
