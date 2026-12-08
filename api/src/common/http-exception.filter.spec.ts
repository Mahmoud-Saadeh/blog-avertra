import {
  Body,
  ConflictException,
  Controller,
  Get,
  Logger,
  NotFoundException,
  Post,
  ServiceUnavailableException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { createPostSchema, type CreatePostInput } from '@blog/shared';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.schema.js';
import { configureApp } from '../configure-app.js';
import { Prisma } from '../generated/prisma/client.js';
import { HttpExceptionFilter } from './http-exception.filter.js';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('query failed', { code, clientVersion: '7.10.1' });

@Controller('errors')
class ErrorsController {
  @Get('not-found')
  notFound() {
    throw new NotFoundException('Post not found');
  }

  @Get('custom-code')
  customCode() {
    throw new ConflictException({ message: 'Email already registered', code: 'EMAIL_TAKEN' });
  }

  @Get('unavailable')
  unavailable() {
    throw new ServiceUnavailableException('Database is unreachable');
  }

  @Get('unique')
  unique() {
    throw prismaError('P2002');
  }

  @Get('missing-record')
  missingRecord() {
    throw prismaError('P2025');
  }

  @Get('crash')
  crash() {
    throw new Error('connection string postgresql://user:secret@db leaked');
  }

  @Post('validate')
  validate(@Body({ schema: createPostSchema }) body: CreatePostInput) {
    return body;
  }
}

const env: Partial<Env> = {
  NODE_ENV: 'development',
  WEB_ORIGIN: 'http://localhost:3000',
  TRUST_PROXY_HOPS: 1,
  DOCS_SECRET: 'TEST_DOCS_SECRET_0123456789abcdefghijklmnop',
};

describe('HttpExceptionFilter', () => {
  let app: NestExpressApplication;
  let http: App;
  const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  const logWarn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ErrorsController],
      providers: [
        { provide: ConfigService, useValue: new ConfigService(env) },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
        { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
      ],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    configureApp(app);
    await app.init();
    http = app.getHttpServer();
  });

  beforeEach(() => {
    logError.mockClear();
    logWarn.mockClear();
  });

  afterAll(async () => {
    await app.close();
    logError.mockRestore();
    logWarn.mockRestore();
  });

  it('keeps the status and message of an HttpException', async () => {
    const res = await request(http).get('/api/v1/errors/not-found').expect(404);
    expect(res.body).toEqual({
      error: { statusCode: 404, code: 'NOT_FOUND', message: 'Post not found' },
    });
    expect(logError).not.toHaveBeenCalled();
  });

  it('uses a code set by the thrower', async () => {
    const res = await request(http).get('/api/v1/errors/custom-code').expect(409);
    expect(res.body.error).toEqual({
      statusCode: 409,
      code: 'EMAIL_TAKEN',
      message: 'Email already registered',
    });
  });

  it('lists validation errors as details', async () => {
    const res = await request(http)
      .post('/api/v1/errors/validate')
      .send({ title: 'Hi', content: 'too short' })
      .expect(400);
    expect(res.body.error).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
    });
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^title: /),
        expect.stringMatching(/^content: /),
      ]),
    );
  });

  it('answers 404 in the same shape for unknown routes', async () => {
    const res = await request(http).get('/api/v1/nope').expect(404);
    expect(res.body.error).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
  });

  it('answers 400 for malformed JSON', async () => {
    const res = await request(http)
      .post('/api/v1/errors/validate')
      .set('Content-Type', 'application/json')
      .send('{"title": ')
      .expect(400);
    expect(res.body.error).toMatchObject({ statusCode: 400, code: 'BAD_REQUEST' });
  });

  it('answers 413 for oversized bodies', async () => {
    const res = await request(http)
      .post('/api/v1/errors/validate')
      .send({ title: 'a'.repeat(101 * 1024) })
      .expect(413);
    expect(res.body.error).toMatchObject({ statusCode: 413, code: 'PAYLOAD_TOO_LARGE' });
  });

  it('maps an unhandled Prisma unique violation to 409', async () => {
    const res = await request(http).get('/api/v1/errors/unique').expect(409);
    expect(res.body.error).toEqual({
      statusCode: 409,
      code: 'CONFLICT',
      message: 'Resource already exists',
    });
  });

  it('maps an unhandled Prisma record-not-found to 404', async () => {
    const res = await request(http).get('/api/v1/errors/missing-record').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('logs unknown errors and answers a generic 500 without leaking details', async () => {
    const res = await request(http).get('/api/v1/errors/crash').expect(500);
    expect(res.body).toEqual({
      error: { statusCode: 500, code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
    expect(JSON.stringify(res.body)).not.toContain('secret');
    expect(logError).toHaveBeenCalledOnce();
    expect(logError.mock.calls[0]?.[0]).toBe('GET /api/v1/errors/crash failed');
  });

  it('keeps the message of 5xx errors thrown on purpose, and logs one warning line', async () => {
    const res = await request(http).get('/api/v1/errors/unavailable').expect(503);
    expect(res.body.error).toEqual({
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Database is unreachable',
    });
    expect(logWarn).toHaveBeenCalledWith(
      'GET /api/v1/errors/unavailable → 503 Database is unreachable',
    );
    expect(logError).not.toHaveBeenCalled();
  });
});
