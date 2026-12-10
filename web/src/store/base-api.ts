import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from './base-query';

/** The one API slice. Each feature adds its endpoints with baseApi.injectEndpoints(). */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Me', 'Post'],
  endpoints: () => ({}),
});
