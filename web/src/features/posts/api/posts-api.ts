import type {
  CreatePostInput,
  CursorPage,
  PostDetail,
  PostSummary,
  UpdatePostInput,
} from '@blog/shared';
import { baseApi } from '@/store/base-api';

const PAGE_SIZE = 10;
const LIST = { type: 'Post', id: 'LIST' } as const;

type PostPage = CursorPage<PostSummary>;

/** Cursor paging for "Load more": the next page starts at the last page's nextCursor. */
const cursorPaging = {
  initialPageParam: null as string | null,
  getNextPageParam: (lastPage: PostPage) => lastPage.nextCursor,
};

function pageParams(cursor: string | null, q?: string) {
  return { limit: PAGE_SIZE, ...(cursor && { cursor }), ...(q && { q }) };
}

export const postsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getPosts: build.infiniteQuery<PostPage, { q?: string }, string | null>({
      infiniteQueryOptions: cursorPaging,
      query: ({ queryArg, pageParam }) => ({
        url: '/posts',
        params: pageParams(pageParam, queryArg.q),
      }),
      providesTags: [LIST],
    }),
    getMyPosts: build.infiniteQuery<PostPage, void, string | null>({
      infiniteQueryOptions: cursorPaging,
      query: ({ pageParam }) => ({ url: '/posts/mine', params: pageParams(pageParam) }),
      providesTags: [LIST],
    }),
    getPost: build.query<PostDetail, string>({
      query: (slug) => `/posts/${encodeURIComponent(slug)}`,
      providesTags: (post) => (post ? [{ type: 'Post', id: post.id }] : []),
    }),
    createPost: build.mutation<PostDetail, CreatePostInput>({
      query: (body) => ({ url: '/posts', method: 'POST', body }),
      invalidatesTags: [LIST],
    }),
    updatePost: build.mutation<PostDetail, { id: string; changes: UpdatePostInput }>({
      query: ({ id, changes }) => ({ url: `/posts/${id}`, method: 'PATCH', body: changes }),
      invalidatesTags: (_, __, { id }) => [{ type: 'Post', id }, LIST],
    }),
    deletePost: build.mutation<void, string>({
      query: (id) => ({ url: `/posts/${id}`, method: 'DELETE' }),
      invalidatesTags: (_, __, id) => [{ type: 'Post', id }, LIST],
    }),
  }),
});

export const {
  useGetPostsInfiniteQuery,
  useGetMyPostsInfiniteQuery,
  useGetPostQuery,
  useCreatePostMutation,
  useUpdatePostMutation,
  useDeletePostMutation,
} = postsApi;
