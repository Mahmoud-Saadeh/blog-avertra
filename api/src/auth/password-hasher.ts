import { Injectable } from '@nestjs/common';
import { randomBytes, type ScryptOptions, scrypt, timingSafeEqual } from 'node:crypto';

interface ScryptParams {
  N: number;
  r: number;
  p: number;
}

// OWASP-recommended (32 MiB, ~100 ms). Stored with each hash, so they can be raised later.
const PARAMS: ScryptParams = { N: 2 ** 15, r: 8, p: 3 };
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

/** node:crypto scrypt, salted, compared in constant time. Format: scrypt$N$r$p$<salt>$<hash>. */
@Injectable()
export class PasswordHasher {
  // Verified for unknown emails, so they cost as much as a wrong password.
  private readonly dummyHash = this.hash(randomBytes(16).toString('hex'));

  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH);
    const key = await derive(password, salt, PARAMS);
    const { N, r, p } = PARAMS;
    return ['scrypt', N, r, p, salt.toString('base64'), key.toString('base64')].join('$');
  }

  async verify(password: string, storedHash: string | undefined): Promise<boolean> {
    const parsed = parse(storedHash ?? (await this.dummyHash));
    if (!parsed) return false;

    const key = await derive(password, parsed.salt, parsed.params);
    const matches = timingSafeEqual(key, parsed.key);
    return matches && storedHash !== undefined;
  }
}

function derive(password: string, salt: Buffer, { N, r, p }: ScryptParams): Promise<Buffer> {
  // scrypt needs 128 * N * r bytes; allow twice that.
  const options: ScryptOptions = { N, r, p, maxmem: 256 * N * r };
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, options, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

function parse(stored: string) {
  const [algorithm, N, r, p, salt, key] = stored.split('$');
  if (algorithm !== 'scrypt' || !N || !r || !p || !salt || !key) return null;
  const decodedKey = Buffer.from(key, 'base64');
  if (decodedKey.length !== KEY_LENGTH) return null;
  return {
    params: { N: Number(N), r: Number(r), p: Number(p) },
    salt: Buffer.from(salt, 'base64'),
    key: decodedKey,
  };
}
