import {
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
  fetchBaseQuery,
} from '@reduxjs/toolkit/query/react';
import { sessionExpired } from './session-expired';

export const API_BASE_URL = '/api/v1';

const rawBaseQuery = fetchBaseQuery({ baseUrl: API_BASE_URL, credentials: 'same-origin' });

// A 401 from these means wrong credentials or a dead refresh token: refreshing can't help.
const NO_REFRESH = new Set(['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout']);

// Parallel requests that all get a 401 wait on the same refresh call instead of each
// rotating the refresh token (the second rotation would look like token reuse).
let refreshing: Promise<boolean> | null = null;

function urlOf(args: string | FetchArgs): string {
  return typeof args === 'string' ? args : args.url;
}

/** On 401: refresh the session once, then retry the request. If refreshing fails, sign out. */
export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  if (refreshing) await refreshing;

  let result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status !== 401 || NO_REFRESH.has(urlOf(args))) return result;

  if (!refreshing) {
    refreshing = Promise.resolve(
      rawBaseQuery({ url: '/auth/refresh', method: 'POST' }, api, extraOptions),
    )
      .then((refresh) => !refresh.error)
      .finally(() => {
        refreshing = null;
      });
  }

  if (await refreshing) {
    result = await rawBaseQuery(args, api, extraOptions);
  } else {
    api.dispatch(sessionExpired());
  }
  return result;
};
