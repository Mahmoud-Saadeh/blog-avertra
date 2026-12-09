import type { Env } from '../src/config/env.schema.js';
import type { UserRecord } from '../src/users/types/user-record.type.js';

/** The config values the HTTP specs need (configureApp, cookies, JWT). */
export const testEnv: Partial<Env> = {
  NODE_ENV: 'development',
  WEB_ORIGIN: 'http://localhost:3000',
  TRUST_PROXY_HOPS: 1,
  DOCS_SECRET: 'TEST_DOCS_SECRET_0123456789abcdefghijklmnop',
  JWT_ACCESS_SECRET: 'test-jwt-secret-0123456789abcdefghijkl',
};

export function makeUser(overrides: Partial<UserRecord> = {}): UserRecord {
  return {
    id: 'user-1',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    ...overrides,
  };
}
