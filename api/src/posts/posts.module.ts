import { Module } from '@nestjs/common';
import { PostsController } from './posts.controller.js';
import { PostsRepository } from './posts.repository.js';
import { PostsService } from './posts.service.js';
import { PrismaPostsRepository } from './prisma-posts.repository.js';

@Module({
  controllers: [PostsController],
  providers: [
    PostsService,
    // The service asks for the contract; this line picks the implementation.
    { provide: PostsRepository, useClass: PrismaPostsRepository },
  ],
})
export class PostsModule {}
