import type { LoginInput, PublicUser, RegisterInput } from '@blog/shared';
import { baseApi } from '@/store/base-api';

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    me: build.query<PublicUser, void>({
      query: () => '/auth/me',
      providesTags: ['Me'],
    }),
    login: build.mutation<PublicUser, LoginInput>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      // "My posts" may still hold the previous user's posts.
      invalidatesTags: ['Post'],
    }),
    register: build.mutation<PublicUser, RegisterInput>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
      invalidatesTags: ['Post'],
    }),
    logout: build.mutation<void, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await queryFulfilled.catch(() => undefined);
        // Drop the user's cached data, whatever the server answered.
        dispatch(baseApi.util.resetApiState());
      },
    }),
  }),
});

export const { useMeQuery, useLoginMutation, useRegisterMutation, useLogoutMutation } = authApi;
