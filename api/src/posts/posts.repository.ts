import type { ListPostsFilter } from './interfaces/list-posts-filter.interface.js';
import type { NewPost } from './types/new-post.type.js';
import type { PostChanges } from './types/post-changes.type.js';
import type { PostRecord } from './types/post-record.type.js';
import type { PostListItem } from './types/post-list-item.type.js';

/**
 * Repository pattern: the service depends on this contract, never on Prisma.
 * An abstract class (not an interface) so it can be the DI token:
 * `{ provide: PostsRepository, useClass: PrismaPostsRepository }`.
 * Unit tests use InMemoryPostsRepository (api/test/) instead.
 */
export abstract class PostsRepository {
  /** Throws a unique violation (isUniqueViolation) when the slug is taken. */
  abstract create(post: NewPost): Promise<PostRecord>;

  abstract findById(id: string): Promise<PostRecord | null>;

  abstract findBySlug(slug: string): Promise<PostRecord | null>;

  /** Newest first, ordered by (createdAt, id). */
  abstract list(filter: ListPostsFilter): Promise<PostListItem[]>;

  /** Only matches the author's own post; null when nothing matched. */
  abstract update(id: string, authorId: string, changes: PostChanges): Promise<PostRecord | null>;

  /** Only matches the author's own post; false when nothing matched. */
  abstract delete(id: string, authorId: string): Promise<boolean>;
}
