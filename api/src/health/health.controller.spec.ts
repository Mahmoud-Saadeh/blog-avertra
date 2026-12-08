import { ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { TerminusModule } from '@nestjs/terminus';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { HttpExceptionFilter } from '../common/http-exception.filter.js';
import type { Env } from '../config/env.schema.js';
import { configureApp } from '../configure-app.js';
import { PrismaService } from '../database/prisma.service.js';
import { DatabaseHealthIndicator } from './database.health.js';
import { HealthController } from './health.controller.js';

const env: Partial<Env> = {
  NODE_ENV: 'development',
  WEB_ORIGIN: 'http://localhost:3000',
  TRUST_PROXY_HOPS: 1,
  DOCS_SECRET: 'TEST_DOCS_SECRET_0123456789abcdefghijklmnop',
};

describe('HealthController', () => {
  let app: NestExpressApplication;
  let http: App;
  const queryRaw = vi.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TerminusModule.forRoot({ logger: false })],
      controllers: [HealthController],
      providers: [
        DatabaseHealthIndicator,
        { provide: PrismaService, useValue: { $queryRaw: queryRaw } },
        { provide: ConfigService, useValue: new ConfigService(env) },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
      ],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    configureApp(app);
    await app.init();
    http = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health answers ok without touching the database', async () => {
    queryRaw.mockClear();
    await request(http).get('/health').expect(200, { status: 'ok' });
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it('GET /ready answers 200 when the database responds', async () => {
    queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
    const res = await request(http).get('/ready').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', info: { database: { status: 'up' } } });
  });

  it('GET /ready answers 503 naming the failed check, without the driver error', async () => {
    queryRaw.mockRejectedValueOnce(new Error('connect ECONNREFUSED postgres://blog:secret@db'));
    const res = await request(http).get('/ready').expect(503);
    expect(res.body).toEqual({
      error: {
        statusCode: 503,
        code: 'NOT_READY',
        message: 'Not ready',
        details: ['database: down'],
      },
    });
  });

  it('GET /ready fails when the database hangs past the timeout', async () => {
    queryRaw.mockReturnValueOnce(new Promise(() => undefined));
    await request(http).get('/ready').expect(503);
  });

  it('probes are not under the API prefix', async () => {
    await request(http).get('/api/v1/health').expect(404);
    await request(http).get('/api/v1/ready').expect(404);
  });
});
