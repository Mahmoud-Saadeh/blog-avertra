import { describe, expect, it } from 'vitest';
import { createPostSchema, updatePostSchema } from './post.schema.js';

const valid = { title: 'Hello world', content: 'Some long enough content' };

describe('createPostSchema', () => {
  it('accepts a valid post and trims fields', () => {
    const result = createPostSchema.parse({ ...valid, title: '  Hello world  ' });
    expect(result.title).toBe('Hello world');
  });

  it('rejects a short title', () => {
    expect(createPostSchema.safeParse({ ...valid, title: 'Hi' }).success).toBe(false);
  });

  it('strips unknown keys such as authorId', () => {
    const result = createPostSchema.parse({ ...valid, authorId: 'someone-else' });
    expect(result).not.toHaveProperty('authorId');
  });
});

describe('updatePostSchema', () => {
  it('rejects an empty update', () => {
    expect(updatePostSchema.safeParse({}).success).toBe(false);
  });

  it('rejects null fields', () => {
    expect(updatePostSchema.safeParse({ title: null }).success).toBe(false);
  });

  it('accepts a partial update', () => {
    expect(updatePostSchema.safeParse({ title: 'New title' }).success).toBe(true);
  });
});
