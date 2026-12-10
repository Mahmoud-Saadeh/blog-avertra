import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreatePostInput, CursorQuery, ListPostsQuery, UpdatePostInput } from '@blog/shared';
import { decodeCursor, toPage } from '../common/cursor.js';
import { isUniqueViolation } from '../common/prisma-errors.js';
import type { PostChanges } from './types/post-changes.type.js';
import type { PostRecord } from './types/post-record.type.js';
import { PostsRepository } from './posts.repository.js';
import { slugify, withRandomSuffix } from './slug.js';

const EXCERPT_LENGTH = 200;
const SLUG_ATTEMPTS = 3;

/** Post rules: slugs, excerpts, paging, and that only the author changes a post. */
@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  async create(authorId: string, input: CreatePostInput): Promise<PostRecord> {
    const base = slugify(input.title);
    // Insert and let the unique index decide; on a collision retry with a random
    // suffix. A lookup first would race with a concurrent post of the same title.
    for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt++) {
      try {
        return await this.postsRepository.create({
          authorId,
          title: input.title,
          content: input.content,
          excerpt: excerptOf(input.content),
          slug: attempt === 0 ? base : withRandomSuffix(base),
        });
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
      }
    }
    throw new ConflictException({ message: 'Could not create a unique URL for this post' });
  }

  /** Newest first. `q` searches titles and content. */
  async list(query: ListPostsQuery, authorId?: string) {
    const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.postsRepository.list({
      take: query.limit + 1,
      cursor,
      search: query.q,
      authorId,
    });
    return toPage(rows, query.limit, cursor);
  }

  listByAuthor(authorId: string, query: CursorQuery) {
    return this.list(query, authorId);
  }

  async getBySlug(slug: string): Promise<PostRecord> {
    const post = await this.postsRepository.findBySlug(slug);
    if (!post) throw postNotFound();
    return post;
  }

  /** 404 if missing, 403 if it's someone else's. The slug stays, so links keep working. */
  async update(id: string, userId: string, input: UpdatePostInput): Promise<PostRecord> {
    await this.findOwned(id, userId);
    const changes: PostChanges = { ...input };
    if (input.content !== undefined) changes.excerpt = excerptOf(input.content);

    const updated = await this.postsRepository.update(id, userId, changes);
    if (!updated) throw postNotFound(); // deleted between the check and the write
    return updated;
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.findOwned(id, userId);
    if (!(await this.postsRepository.delete(id, userId))) throw postNotFound();
  }

  private async findOwned(id: string, userId: string): Promise<PostRecord> {
    const post = await this.postsRepository.findById(id);
    if (!post) throw postNotFound();
    if (post.authorId !== userId) {
      throw new ForbiddenException({
        message: 'You can only change your own posts',
        code: 'NOT_POST_OWNER',
      });
    }
    return post;
  }
}

/** The first ~200 characters on one line, cut at a word boundary. */
export function excerptOf(content: string): string {
  const text = content.replace(/\s+/g, ' ').trim();
  if (text.length <= EXCERPT_LENGTH) return text;
  const cut = text.slice(0, EXCERPT_LENGTH);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > EXCERPT_LENGTH / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

function postNotFound() {
  return new NotFoundException({ message: 'Post not found', code: 'POST_NOT_FOUND' });
}
