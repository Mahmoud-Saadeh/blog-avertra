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

// The API treats a second use of a refresh token as theft and ends the session. So parallel
// requests share one refresh, and tabs, which share the cookie, take turns (refreshAcrossTabs).
let refreshing: Promise<boolean> | null = null;

async function refreshAcrossTabs(refresh: () => Promise<boolean>): Promise<boolean> {
  const locks = globalThis.navigator?.locks;
  return locks ? await locks.request('auth-refresh', refresh) : refresh();
}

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
    refreshing = refreshAcrossTabs(async () => {
      const refresh = await rawBaseQuery(
        { url: '/auth/refresh', method: 'POST' },
        api,
        extraOptions,
      );
      return !refresh.error;
    }).finally(() => {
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
