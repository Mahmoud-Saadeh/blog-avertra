import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryPostsRepository } from '../../test/in-memory-posts.repository.js';
import { PostsService } from './posts.service.js';
import { slugify } from './slug.js';

const ALICE = '01936f3e-0000-7000-8000-000000000001';
const BOB = '01936f3e-0000-7000-8000-000000000002';
const post = { title: 'Hello World', content: 'Some long enough content' };

describe('PostsService', () => {
  let postsRepository: InMemoryPostsRepository;
  let postsService: PostsService;

  beforeEach(() => {
    postsRepository = new InMemoryPostsRepository();
    postsService = new PostsService(postsRepository);
  });

  it('gives a second post with the same title its own slug', async () => {
    const first = await postsService.create(ALICE, post);
    const second = await postsService.create(BOB, post);

    expect(first.slug).toBe('hello-world');
    expect(second.slug).toMatch(/^hello-world-[0-9a-f]{6}$/);
  });

  it('lets only the author change a post: 403 for others, 404 when missing', async () => {
    const { id } = await postsService.create(ALICE, post);

    await expect(postsService.update(id, BOB, { title: 'Hijacked' })).rejects.toThrow(
      ForbiddenException,
    );
    await expect(postsService.delete(id, BOB)).rejects.toThrow(ForbiddenException);
    await expect(
      postsService.update(crypto.randomUUID(), ALICE, { title: 'Nope' }),
    ).rejects.toThrow(NotFoundException);

    await postsService.delete(id, ALICE);
    expect(postsRepository.posts).toHaveLength(0);
  });

  it('pages forward through every post once, then back through the same pages', async () => {
    for (let i = 0; i < 5; i++) await postsService.create(ALICE, { ...post, title: `Post ${i}` });
    const ids = (page: { data: { id: string }[] }) => page.data.map((p) => p.id);

    const forward: string[][] = [];
    let page = await postsService.list({ limit: 2 });
    expect(page.prevCursor).toBeNull();
    forward.push(ids(page));
    while (page.nextCursor) {
      page = await postsService.list({ limit: 2, cursor: page.nextCursor });
      forward.push(ids(page));
    }
    expect(forward.flat()).toHaveLength(5);
    expect(new Set(forward.flat()).size).toBe(5);

    const backward: string[][] = [ids(page)];
    while (page.prevCursor) {
      page = await postsService.list({ limit: 2, cursor: page.prevCursor });
      backward.unshift(ids(page));
    }
    expect(backward).toEqual(forward);
  });

  it('answers 400 for a cursor the API did not produce', async () => {
    await expect(postsService.list({ limit: 10, cursor: 'garbage' })).rejects.toThrow(
      BadRequestException,
    );
  });
});

describe('slugify', () => {
  it('makes readable URL slugs, keeping non-Latin titles', () => {
    expect(slugify('  Hello, World! Café ')).toBe('hello-world-cafe');
    expect(slugify('مرحبا بالعالم')).toBe('مرحبا-بالعالم');
    expect(slugify('!!!')).toBe('post');
  });
});
