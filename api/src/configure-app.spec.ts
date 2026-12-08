import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Request } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Env } from './config/env.schema.js';
import { configureApp } from './configure-app.js';

@Controller('things')
class ThingsController {
  @Get()
  list(@Req() req: Request) {
    return { ip: req.ip, cookies: req.cookies as Record<string, string> };
  }

  @Post()
  create(@Body() body: unknown) {
    return body;
  }
}

@Controller('health')
class ProbeController {
  @Get()
  check() {
    return { status: 'ok' };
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
      controllers: [ThingsController, ProbeController],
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

  it('serves routes under the /api/v1 prefix', async () => {
    await request(http).get('/api/v1/things').expect(200);
    await request(http).get('/things').expect(404);
  });

  it('keeps the health probe outside the prefix', async () => {
    await request(http).get('/health').expect(200, { status: 'ok' });
    await request(http).get('/api/v1/health').expect(404);
  });

  it('sets security headers (helmet)', async () => {
    const res = await request(http).get('/api/v1/things');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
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

  it('parses cookies', async () => {
    const res = await request(http).get('/api/v1/things').set('Cookie', 'theme=dark');
    expect(res.body.cookies).toEqual({ theme: 'dark' });
  });

  it('trusts one proxy hop for the client IP', async () => {
    const res = await request(http).get('/api/v1/things').set('X-Forwarded-For', '203.0.113.7');
    expect(res.body.ip).toBe('203.0.113.7');
  });

  it('rejects JSON bodies over 100 kB with 413', async () => {
    await request(http)
      .post('/api/v1/things')
      .send({ text: 'a'.repeat(101 * 1024) })
      .expect(413);
    await request(http).post('/api/v1/things').send({ text: 'small' }).expect(201);
  });
});
