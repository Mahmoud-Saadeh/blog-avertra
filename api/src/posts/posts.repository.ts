import type { ListPostsFilter } from './interfaces/list-posts-filter.interface.js';
import type { NewPost } from './types/new-post.type.js';
import type { PostChanges } from './types/post-changes.type.js';
import type { PostRecord } from './types/post-record.type.js';
import type { PostListItem } from './types/post-list-item.type.js';

/**
 * Repository pattern: PostsService depends on this contract, never on Prisma. An abstract
 * class rather than an interface, so it can be the DI token.
 */
export abstract class PostsRepository {
  /** Throws a unique violation when the slug is taken. */
  abstract create(post: NewPost): Promise<PostRecord>;

  abstract findById(id: string): Promise<PostRecord | null>;

  abstract findBySlug(slug: string): Promise<PostRecord | null>;

  abstract list(filter: ListPostsFilter): Promise<PostListItem[]>;

  /** Only matches the author's own post; null when nothing matched. */
  abstract update(id: string, authorId: string, changes: PostChanges): Promise<PostRecord | null>;

  /** Only matches the author's own post; false when nothing matched. */
  abstract delete(id: string, authorId: string): Promise<boolean>;
}
