import type { PublicUser } from '@blog/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '@/store/store';
import { apiErrorReply, createFakeApi } from '@/test/fake-api';
import { authApi } from './api/auth-api';
import { noSessionFound, selectAuthStatus, selectCurrentUser } from './auth.slice';

const fake = vi.hoisted(() => ({ api: null as ReturnType<typeof createFakeApi> | null }));

vi.mock('@reduxjs/toolkit/query/react', async (importOriginal) => {
  const { createFakeApi } = await import('@/test/fake-api');
  fake.api = createFakeApi();
  return {
    ...(await importOriginal<object>()),
    fetchBaseQuery: () => fake.api!.baseQuery,
  };
});

const user: PublicUser = {
  id: '0193b1f2-0000-7000-8000-000000000001',
  email: 'writer@example.test',
  name: 'Writer',
  createdAt: '2026-12-01T00:00:00.000Z',
};
const unauthorized = apiErrorReply(401, 'UNAUTHORIZED', 'Not signed in');

describe('auth state', () => {
  const api = fake.api!;
  let store: ReturnType<typeof makeStore>;
  const status = () => selectAuthStatus(store.getState());

  beforeEach(() => {
    api.reset();
    store = makeStore();
  });

  it('starts as loading, so the UI shows no signed-out flash before the check', () => {
    expect(status()).toBe('loading');
    store.dispatch(noSessionFound());
    expect(status()).toBe('anonymous');
  });

  it('is authenticated with the user after a successful login', async () => {
    api.reply('/auth/login', { data: user });

    await store.dispatch(
      authApi.endpoints.login.initiate({ email: user.email, password: 'secret-password' }),
    );

    expect(status()).toBe('authenticated');
    expect(selectCurrentUser(store.getState())).toEqual(user);
  });

  it('is anonymous when the session check fails and the refresh fails too', async () => {
    api.reply('/auth/me', unauthorized);
    api.reply('/auth/refresh', unauthorized);

    await store.dispatch(authApi.endpoints.me.initiate());

    expect(status()).toBe('anonymous');
    expect(selectCurrentUser(store.getState())).toBeNull();
  });

  it('signs out and drops cached data on logout, even if the request fails', async () => {
    api.reply('/auth/login', { data: user });
    api.reply('/auth/logout', apiErrorReply(500, 'INTERNAL', 'Server error'));
    await store.dispatch(
      authApi.endpoints.login.initiate({ email: user.email, password: 'secret-password' }),
    );

    await store.dispatch(authApi.endpoints.logout.initiate());

    expect(status()).toBe('anonymous');
    expect(store.getState().api.mutations).toEqual({});
  });
});
