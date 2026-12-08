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
        'NODE_ENV: must be one of: development, test, production',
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
      'NODE_ENV: must be one of: development, test, production',
    ]);
  });
});
