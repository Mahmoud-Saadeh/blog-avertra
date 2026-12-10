import { Body, Controller, Get, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Env } from './config/env.schema.js';
import { configureApp } from './configure-app.js';

@Controller('things')
class ThingsController {
  @Get()
  list() {
    return [];
  }

  @Post()
  create(@Body() body: unknown) {
    return body;
  }
}

const env: Partial<Env> = {
  NODE_ENV: 'development',
  WEB_ORIGIN: 'http://localhost:3000',
  TRUST_PROXY_HOPS: 1,
  DOCS_SECRET: 'TEST_DOCS_SECRET_0123456789abcdefghijklmnop',
};

describe('configureApp', () => {
  let app: NestExpressApplication;
  let http: App;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ThingsController],
      providers: [{ provide: ConfigService, useValue: new ConfigService(env) }],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    configureApp(app);
    await app.init();
    http = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('allows CORS with credentials for the web origin only', async () => {
    const allowed = await request(http)
      .get('/api/v1/things')
      .set('Origin', 'http://localhost:3000');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');

    const other = await request(http).get('/api/v1/things').set('Origin', 'https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects JSON bodies over 100 kB with 413', async () => {
    await request(http)
      .post('/api/v1/things')
      .send({ text: 'a'.repeat(101 * 1024) })
      .expect(413);
    await request(http).post('/api/v1/things').send({ text: 'small' }).expect(201);
  });
});
