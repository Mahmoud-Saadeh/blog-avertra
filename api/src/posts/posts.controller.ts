import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  SerializeOptions,
} from '@nestjs/common';
import {
  type CreatePostInput,
  createPostSchema,
  cursorPageSchema,
  type CursorQuery,
  cursorQuerySchema,
  type ListPostsQuery,
  listPostsQuerySchema,
  postDetailSchema,
  postIdSchema,
  postSlugSchema,
  postSummarySchema,
  type UpdatePostInput,
  updatePostSchema,
} from '@blog/shared';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ACCESS_COOKIE } from '../auth/auth.constants.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Public } from '../auth/decorators/public.decorator.js';
import type { UserRecord } from '../users/types/user-record.type.js';
import type { PostRecord } from './types/post-record.type.js';
import { PostsService } from './posts.service.js';
import type { PostListItem } from './types/post-list-item.type.js';

const postPageSchema = cursorPageSchema(postSummarySchema);

interface PostPage {
  data: PostListItem[];
  nextCursor: string | null;
  prevCursor: string | null;
}

@ApiTags('posts')
@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @Public()
  @SerializeOptions({ schema: postPageSchema })
  @ApiOkResponse({ description: '{ data, nextCursor }: newest first; pass nextCursor for more' })
  list(@Query({ schema: listPostsQuerySchema }) query: ListPostsQuery): Promise<PostPage> {
    return this.postsService.list(query);
  }

  // Declared before ':slug', or Express would treat "mine" as a slug.
  @Get('mine')
  @SerializeOptions({ schema: postPageSchema })
  @ApiCookieAuth(ACCESS_COOKIE)
  @ApiOkResponse({ description: "The signed-in user's posts, newest first" })
  mine(
    @CurrentUser() user: UserRecord,
    @Query({ schema: cursorQuerySchema }) query: CursorQuery,
  ): Promise<PostPage> {
    return this.postsService.listByAuthor(user.id, query);
  }

  @Get(':slug')
  @Public()
  @SerializeOptions({ schema: postDetailSchema })
  @ApiNotFoundResponse({ description: 'POST_NOT_FOUND' })
  bySlug(@Param('slug', { schema: postSlugSchema }) slug: string): Promise<PostRecord> {
    return this.postsService.getBySlug(slug);
  }

  @Post()
  @SerializeOptions({ schema: postDetailSchema })
  @ApiCookieAuth(ACCESS_COOKIE)
  @ApiCreatedResponse({ description: 'The new post, with its generated slug' })
  create(
    @CurrentUser() user: UserRecord,
    @Body({ schema: createPostSchema }) body: CreatePostInput,
  ): Promise<PostRecord> {
    return this.postsService.create(user.id, body);
  }

  @Patch(':id')
  @SerializeOptions({ schema: postDetailSchema })
  @ApiCookieAuth(ACCESS_COOKIE)
  @ApiNotFoundResponse({ description: 'POST_NOT_FOUND' })
  @ApiForbiddenResponse({ description: 'NOT_POST_OWNER' })
  update(
    @CurrentUser() user: UserRecord,
    @Param('id', { schema: postIdSchema }) id: string,
    @Body({ schema: updatePostSchema }) body: UpdatePostInput,
  ): Promise<PostRecord> {
    return this.postsService.update(id, user.id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiCookieAuth(ACCESS_COOKIE)
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiNotFoundResponse({ description: 'POST_NOT_FOUND' })
  @ApiForbiddenResponse({ description: 'NOT_POST_OWNER' })
  async delete(
    @CurrentUser() user: UserRecord,
    @Param('id', { schema: postIdSchema }) id: string,
  ): Promise<void> {
    await this.postsService.delete(id, user.id);
  }
}
