import { describe, expect, it } from 'vitest';
import { envSchema } from './env.schema.js';

const valid = {
  NODE_ENV: 'development',
  PORT: '4000',
  POSTGRES_USER: 'blog',
  POSTGRES_PASSWORD: 'blog',
  POSTGRES_DB: 'blog',
  DB_HOST: 'localhost',
  DB_PORT: '5433',
  WEB_ORIGIN: 'http://localhost:3000',
  TRUST_PROXY_HOPS: '1',
  DOCS_SECRET: 'TEST_DOCS_SECRET_0123456789abcdefghijklmnop',
  JWT_ACCESS_SECRET: 'test-jwt-secret-0123456789abcdefghijkl',
};

const errorsFor = (input: Record<string, unknown>) => {
  const result = envSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
};

describe('envSchema', () => {
  it('has no defaults: every missing variable is reported', () => {
    expect(errorsFor({})).toEqual(
      expect.arrayContaining([
        'POSTGRES_USER: is required',
        'POSTGRES_PASSWORD: is required',
        'POSTGRES_DB: is required',
        'DB_HOST: is required',
        'DB_PORT: is required',
        'PORT: is required',
        'WEB_ORIGIN: is required',
        'TRUST_PROXY_HOPS: is required',
        'DOCS_SECRET: is required',
        'JWT_ACCESS_SECRET: is required',
        'NODE_ENV: must be one of: development, production',
      ]),
    );
  });

  it('requires a JWT secret of at least 32 bytes', () => {
    expect(errorsFor({ ...valid, JWT_ACCESS_SECRET: 'x'.repeat(31) })).toEqual([
      'JWT_ACCESS_SECRET: must be at least 32 bytes (HS256 key)',
    ]);
    expect(errorsFor({ ...valid, JWT_ACCESS_SECRET: 'x'.repeat(32) })).toEqual([]);
  });
});
