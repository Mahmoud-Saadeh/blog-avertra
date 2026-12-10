import { Injectable } from '@nestjs/common';
import { isRecordNotFound } from '../common/prisma-errors.js';
import { PrismaService } from '../database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { ListPostsFilter } from './interfaces/list-posts-filter.interface.js';
import type { NewPost } from './types/new-post.type.js';
import type { PostChanges } from './types/post-changes.type.js';
import type { PostRecord } from './types/post-record.type.js';
import { PostsRepository } from './posts.repository.js';
import type { PostListItem } from './types/post-list-item.type.js';

// Every query loads the author's public fields in the same query (no N+1).
// Must match PostRecord: the return types below fail to compile if they drift apart.
const withAuthor = {
  author: { select: { id: true, name: true } },
} as const satisfies Prisma.PostInclude;
const newestFirst = [{ createdAt: 'desc' }, { id: 'desc' }] as const;
const oldestFirst = [{ createdAt: 'asc' }, { id: 'asc' }] as const;

@Injectable()
export class PrismaPostsRepository extends PostsRepository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  create(post: NewPost): Promise<PostRecord> {
    return this.prismaService.post.create({ data: post, include: withAuthor });
  }

  findById(id: string): Promise<PostRecord | null> {
    return this.prismaService.post.findUnique({ where: { id }, include: withAuthor });
  }

  findBySlug(slug: string): Promise<PostRecord | null> {
    return this.prismaService.post.findUnique({ where: { slug }, include: withAuthor });
  }

  async list({ take, cursor, search, authorId }: ListPostsFilter): Promise<PostListItem[]> {
    const where: Prisma.PostWhereInput[] = [];
    if (authorId) where.push({ authorId });
    if (search) {
      where.push({
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { content: { contains: search, mode: 'insensitive' } },
        ],
      });
    }
    const backward = cursor?.direction === 'prev';
    if (cursor) {
      // (createdAt, id) < cursor going forward, > cursor going back: the id breaks
      // ties between equal timestamps.
      const op = backward ? 'gt' : 'lt';
      where.push({
        OR: [
          { createdAt: { [op]: cursor.createdAt } },
          { createdAt: cursor.createdAt, id: { [op]: cursor.id } },
        ],
      });
    }

    // Going back, read the rows nearest the cursor (oldest first) so `take` cuts
    // the far end, then flip them to the usual newest-first order.
    const rows = await this.prismaService.post.findMany({
      where: { AND: where },
      orderBy: backward ? [...oldestFirst] : [...newestFirst],
      take,
      omit: { content: true },
      include: withAuthor,
    });
    return backward ? rows.reverse() : rows;
  }

  async update(id: string, authorId: string, changes: PostChanges): Promise<PostRecord | null> {
    try {
      // authorId in the WHERE: a post that changed owner or was deleted meanwhile isn't touched.
      return await this.prismaService.post.update({
        where: { id, authorId },
        data: changes,
        include: withAuthor,
      });
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw error;
    }
  }

  async delete(id: string, authorId: string): Promise<boolean> {
    const { count } = await this.prismaService.post.deleteMany({ where: { id, authorId } });
    return count > 0;
  }
}
