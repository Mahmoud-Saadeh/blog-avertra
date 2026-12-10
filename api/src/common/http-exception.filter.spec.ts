import {
  Body,
  ConflictException,
  Controller,
  Get,
  Logger,
  Post,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { createPostSchema, type CreatePostInput } from '@blog/shared';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.schema.js';
import { configureApp } from '../configure-app.js';
import { HttpExceptionFilter } from './http-exception.filter.js';

@Controller('errors')
class ErrorsController {
  @Get('custom-code')
  customCode() {
    throw new ConflictException({ message: 'Email already registered', code: 'EMAIL_TAKEN' });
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

  afterAll(async () => {
    await app.close();
    logError.mockRestore();
  });

  it('keeps the status, message and code set by the thrower', async () => {
    const res = await request(http).get('/api/v1/errors/custom-code').expect(409);
    expect(res.body).toEqual({
      error: { statusCode: 409, code: 'EMAIL_TAKEN', message: 'Email already registered' },
    });
  });

  it('lists validation errors as details', async () => {
    const res = await request(http)
      .post('/api/v1/errors/validate')
      .send({ title: 'Hi', content: 'too short' })
      .expect(400);
    expect(res.body.error).toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR' });
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^title: /),
        expect.stringMatching(/^content: /),
      ]),
    );
  });

  it('logs unknown errors and answers a generic 500 without leaking details', async () => {
    const res = await request(http).get('/api/v1/errors/crash').expect(500);
    expect(res.body).toEqual({
      error: { statusCode: 500, code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
    expect(logError).toHaveBeenCalledOnce();
  });
});
