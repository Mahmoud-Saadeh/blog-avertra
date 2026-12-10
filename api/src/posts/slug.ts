import { randomBytes } from 'node:crypto';

const MAX_LENGTH = 80;

/**
 * "Hello, World!" → "hello-world". Keeps letters of any script, so an Arabic
 * title still gets a readable slug instead of an empty one; drops accents and marks.
 */
export function slugify(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '') // accents and diacritics: "café" → "cafe"
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_LENGTH)
    .replace(/-+$/, '');
  return slug || 'post';
}

/** "hello-world" → "hello-world-3f9a1c": used when the plain slug is taken. */
export function withRandomSuffix(slug: string): string {
  return `${slug}-${randomBytes(3).toString('hex')}`;
}
