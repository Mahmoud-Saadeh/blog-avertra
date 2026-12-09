import { describe, expect, it } from 'vitest';
import { registerSchema } from './auth.schema.js';

const valid = { name: 'Ada Lovelace', email: 'ada@example.com', password: 'secret123' };

describe('registerSchema', () => {
  it('trims and lower-cases the email before checking it', () => {
    expect(registerSchema.parse({ ...valid, email: '  Ada@Example.COM ' }).email).toBe(
      'ada@example.com',
    );
  });

  it('requires a password of 8+ characters with a letter and a number', () => {
    for (const password of ['short1', 'onlyletters', '12345678']) {
      expect(registerSchema.safeParse({ ...valid, password }).success).toBe(false);
    }
  });
});
