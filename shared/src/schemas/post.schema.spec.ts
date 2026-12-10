import { describe, expect, it } from 'vitest';
import { createPostSchema, updatePostSchema } from './post.schema.js';

const valid = { title: 'Hello world', content: 'Some long enough content' };

describe('createPostSchema', () => {
  it('strips unknown keys such as authorId', () => {
    const result = createPostSchema.parse({ ...valid, authorId: 'someone-else' });
    expect(result).not.toHaveProperty('authorId');
  });
});

describe('updatePostSchema', () => {
  it('rejects an empty update', () => {
    expect(updatePostSchema.safeParse({}).success).toBe(false);
  });
});
