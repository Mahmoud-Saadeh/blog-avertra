import { describe, expect, it } from 'vitest';
import { databaseUrl } from './database-url.js';
import type { DatabaseEnv } from './env.schema.js';

const env: DatabaseEnv = {
  POSTGRES_USER: 'app',
  POSTGRES_PASSWORD: 'secret',
  POSTGRES_DB: 'blogdb',
  DB_HOST: 'db',
  DB_PORT: 5432,
};

describe('databaseUrl', () => {
  it('builds the URL from the POSTGRES_* variables', () => {
    expect(databaseUrl(env)).toBe('postgresql://app:secret@db:5432/blogdb?schema=public');
  });

  it('encodes special characters in the password', () => {
    const url = databaseUrl({ ...env, POSTGRES_PASSWORD: 'p@ss:w/rd#1' });
    expect(url).toContain(':p%40ss%3Aw%2Frd%231@db:5432/');
    expect(decodeURIComponent(new URL(url).password)).toBe('p@ss:w/rd#1');
  });
});
