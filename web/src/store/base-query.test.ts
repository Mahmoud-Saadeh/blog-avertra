import type { BaseQueryApi } from '@reduxjs/toolkit/query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiErrorReply, createFakeApi } from '@/test/fake-api';
import { baseQueryWithReauth } from './base-query';
import { sessionExpired } from './session-expired';

const fake = vi.hoisted(() => ({ api: null as ReturnType<typeof createFakeApi> | null }));

vi.mock('@reduxjs/toolkit/query/react', async (importOriginal) => {
  const { createFakeApi } = await import('@/test/fake-api');
  fake.api = createFakeApi();
  return {
    ...(await importOriginal<object>()),
    fetchBaseQuery: () => fake.api!.baseQuery,
  };
});

const unauthorized = apiErrorReply(401, 'UNAUTHORIZED', 'Not signed in');

describe('baseQueryWithReauth', () => {
  const api = fake.api!;
  const dispatch = vi.fn();
  const queryApi = { dispatch } as unknown as BaseQueryApi;

  beforeEach(() => {
    api.reset();
    dispatch.mockClear();
  });

  it('refreshes the session once on a 401, then retries the request', async () => {
    let signedIn = false;
    api.reply('/posts/mine', () => (signedIn ? { data: ['post'] } : unauthorized));
    api.reply('/auth/refresh', () => {
      signedIn = true;
      return { data: null };
    });

    const result = await baseQueryWithReauth('/posts/mine', queryApi, {});

    expect(result).toEqual({ data: ['post'] });
    expect(api.calls).toEqual(['/posts/mine', '/auth/refresh', '/posts/mine']);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('signs out when the refresh fails, without retrying', async () => {
    api.reply('/posts/mine', unauthorized);
    api.reply('/auth/refresh', unauthorized);

    const result = await baseQueryWithReauth('/posts/mine', queryApi, {});

    expect(result).toEqual(unauthorized);
    expect(api.calls).toEqual(['/posts/mine', '/auth/refresh']);
    expect(dispatch).toHaveBeenCalledWith(sessionExpired());
  });

  it('never refreshes for a failed login (wrong credentials)', async () => {
    api.reply('/auth/login', unauthorized);

    await baseQueryWithReauth({ url: '/auth/login', method: 'POST' }, queryApi, {});

    expect(api.calls).toEqual(['/auth/login']);
  });

  it('shares one refresh between parallel requests that get a 401', async () => {
    let signedIn = false;
    api.reply('/a', () => (signedIn ? { data: 'a' } : unauthorized));
    api.reply('/b', () => (signedIn ? { data: 'b' } : unauthorized));
    api.reply('/auth/refresh', () => {
      signedIn = true;
      return { data: null };
    });

    const results = await Promise.all([
      baseQueryWithReauth('/a', queryApi, {}),
      baseQueryWithReauth('/b', queryApi, {}),
    ]);

    expect(results).toEqual([{ data: 'a' }, { data: 'b' }]);
    // A second refresh would rotate the token twice, which the API treats as token theft.
    expect(api.calls.filter((url) => url === '/auth/refresh')).toHaveLength(1);
  });
});
