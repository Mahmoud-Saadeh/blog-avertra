import { describe, expect, it } from 'vitest';
import { PasswordHasher } from './password-hasher.js';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  it('verifies the password it hashed and rejects others', async () => {
    const hash = await hasher.hash('correct horse 1');
    expect(hash).not.toContain('correct horse 1');
    expect(await hasher.verify('correct horse 1', hash)).toBe(true);
    expect(await hasher.verify('correct horse 2', hash)).toBe(false);
  });

  it('answers false for an unknown user (checked against a dummy hash)', async () => {
    expect(await hasher.verify('any password 1', undefined)).toBe(false);
  });
});
