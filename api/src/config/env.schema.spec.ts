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
  it('accepts a complete environment and converts ports to numbers', () => {
    const env = envSchema.parse(valid);
    expect(env.PORT).toBe(4000);
    expect(env.DB_PORT).toBe(5433);
    expect(env.TRUST_PROXY_HOPS).toBe(1);
  });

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

  it('rejects empty values', () => {
    expect(errorsFor({ ...valid, POSTGRES_PASSWORD: '  ' })).toEqual([
      'POSTGRES_PASSWORD: must not be empty',
    ]);
  });

  it('rejects an invalid port', () => {
    expect(errorsFor({ ...valid, DB_PORT: 'abc' })).toEqual(['DB_PORT: must be a port number']);
    expect(errorsFor({ ...valid, PORT: '70000' })).toEqual(['PORT: must be a port number']);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(errorsFor({ ...valid, NODE_ENV: 'staging' })).toEqual([
      'NODE_ENV: must be one of: development, production',
    ]);
  });

  it('accepts 0 proxy hops and rejects negative or fractional values', () => {
    expect(errorsFor({ ...valid, TRUST_PROXY_HOPS: '0' })).toEqual([]);
    expect(errorsFor({ ...valid, TRUST_PROXY_HOPS: '-1' })).toHaveLength(1);
    expect(errorsFor({ ...valid, TRUST_PROXY_HOPS: '1.5' })).toHaveLength(1);
  });

  it('requires a JWT secret of at least 32 bytes', () => {
    expect(errorsFor({ ...valid, JWT_ACCESS_SECRET: 'x'.repeat(31) })).toEqual([
      'JWT_ACCESS_SECRET: must be at least 32 bytes (HS256 key)',
    ]);
    expect(errorsFor({ ...valid, JWT_ACCESS_SECRET: 'x'.repeat(32) })).toEqual([]);
  });

  it('requires DOCS_SECRET to be long and URL-safe', () => {
    expect(errorsFor({ ...valid, DOCS_SECRET: 'short' })).toEqual([
      'DOCS_SECRET: must be at least 32 characters',
    ]);
    expect(errorsFor({ ...valid, DOCS_SECRET: `${'a'.repeat(32)}/../x` })).toEqual([
      'DOCS_SECRET: must only contain letters, digits, "_" and "-" (URL-safe)',
    ]);
  });

  it('requires WEB_ORIGIN to be a bare http(s) origin', () => {
    expect(errorsFor({ ...valid, WEB_ORIGIN: 'https://blog.example.com' })).toEqual([]);
    expect(errorsFor({ ...valid, WEB_ORIGIN: 'http://localhost:3000/' })).toEqual([
      'WEB_ORIGIN: must be an origin only (no path or trailing slash), e.g. http://localhost:3000',
    ]);
    expect(errorsFor({ ...valid, WEB_ORIGIN: 'localhost:3000' })).toEqual([
      'WEB_ORIGIN: must be an http(s) URL',
    ]);
  });
});
