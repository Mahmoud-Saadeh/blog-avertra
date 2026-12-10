import { randomUUID } from 'node:crypto';
import type { AuthorSummary } from '@blog/shared';
import { Prisma } from '../src/generated/prisma/client.js';
import type { ListPostsFilter } from '../src/posts/interfaces/list-posts-filter.interface.js';
import type { NewPost } from '../src/posts/types/new-post.type.js';
import type { PostChanges } from '../src/posts/types/post-changes.type.js';
import type { PostRecord } from '../src/posts/types/post-record.type.js';
import { PostsRepository } from '../src/posts/posts.repository.js';
import type { PostListItem } from '../src/posts/types/post-list-item.type.js';

/**
 * The second implementation of PostsRepository: same contract, kept in memory.
 * Service tests run against it, so they check real behaviour (slug collisions,
 * paging, ownership) without a database or per-call mocks.
 */
export class InMemoryPostsRepository extends PostsRepository {
  readonly posts: PostRecord[] = [];

  constructor(private readonly authors: Record<string, AuthorSummary> = {}) {
    super();
  }

  async create(post: NewPost): Promise<PostRecord> {
    if (this.posts.some((existing) => existing.slug === post.slug)) {
      // What Prisma throws for the unique index on slug.
      throw new Prisma.PrismaClientKnownRequestError('Unique constraint failed on slug', {
        code: 'P2002',
        clientVersion: Prisma.prismaVersion.client,
      });
    }
    const now = new Date();
    const record: PostRecord = {
      ...post,
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      author: this.authors[post.authorId] ?? { id: post.authorId, name: 'Author' },
    };
    this.posts.push(record);
    return { ...record };
  }

  async findById(id: string) {
    return this.copy(this.posts.find((post) => post.id === id));
  }

  async findBySlug(slug: string) {
    return this.copy(this.posts.find((post) => post.slug === slug));
  }

  async list({ take, cursor, search, authorId }: ListPostsFilter): Promise<PostListItem[]> {
    const needle = search?.toLowerCase();
    const backward = cursor?.direction === 'prev';
    const rows = this.posts
      .filter((post) => !authorId || post.authorId === authorId)
      .filter(
        (post) =>
          !needle ||
          post.title.toLowerCase().includes(needle) ||
          post.content.toLowerCase().includes(needle),
      )
      // After the cursor going forward, before it going back.
      .filter((post) => !cursor || compareNewestFirst(post, cursor) * (backward ? -1 : 1) > 0)
      // Nearest the cursor first, so take cuts the far end.
      .sort((a, b) => compareNewestFirst(a, b) * (backward ? -1 : 1))
      .slice(0, take)
      .map(({ content: _content, ...item }) => item);
    return backward ? rows.reverse() : rows;
  }

  async update(id: string, authorId: string, changes: PostChanges) {
    const post = this.posts.find((p) => p.id === id && p.authorId === authorId);
    if (!post) return null;
    Object.assign(post, changes, { updatedAt: new Date() });
    return { ...post };
  }

  async delete(id: string, authorId: string) {
    const index = this.posts.findIndex((p) => p.id === id && p.authorId === authorId);
    if (index === -1) return false;
    this.posts.splice(index, 1);
    return true;
  }

  private copy(post: PostRecord | undefined): PostRecord | null {
    return post ? { ...post } : null;
  }
}

/** Sorts by (createdAt, id) descending, like the SQL ORDER BY. */
function compareNewestFirst(
  a: { createdAt: Date; id: string },
  b: { createdAt: Date; id: string },
) {
  return b.createdAt.getTime() - a.createdAt.getTime() || (b.id < a.id ? -1 : b.id > a.id ? 1 : 0);
}
