import type { PostDetail } from '@blog/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '@/store/store';
import { createFakeApi } from '@/test/fake-api';
import { refreshPostPage } from '../actions';
import { PostForm } from './PostForm';

const fake = vi.hoisted(() => ({
  api: null as ReturnType<typeof createFakeApi> | null,
  push: vi.fn(),
}));

vi.mock('@reduxjs/toolkit/query/react', async (importOriginal) => {
  const { createFakeApi } = await import('@/test/fake-api');
  fake.api = createFakeApi();
  return {
    ...(await importOriginal<object>()),
    fetchBaseQuery: () => fake.api!.baseQuery,
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: fake.push, back: vi.fn() }),
}));

vi.mock('../actions', () => ({ refreshPostPage: vi.fn() }));

const saved: PostDetail = {
  id: '0193b1f2-0000-7000-8000-0000000000aa',
  title: 'My first post',
  slug: 'my-first-post',
  content: 'Some long enough content',
  excerpt: 'Some long enough content',
  author: { id: '0193b1f2-0000-7000-8000-000000000001', name: 'Writer' },
  createdAt: '2026-12-11T08:00:00.000Z',
  updatedAt: '2026-12-11T08:00:00.000Z',
};

function renderForm(post?: PostDetail) {
  render(
    <Provider store={makeStore()}>
      <PostForm post={post} />
    </Provider>,
  );
  return userEvent.setup();
}

describe('PostForm', () => {
  const api = fake.api!;
  const sentRequest = () => api.baseQuery.mock.calls.at(0)?.[0];

  beforeEach(() => {
    api.reset();
    fake.push.mockClear();
    vi.mocked(refreshPostPage).mockClear();
  });

  it("shows the shared schema's errors without calling the API", async () => {
    const user = renderForm();

    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Title must be at least 3 characters')).toBeDefined();
    expect(screen.getByText('Content must be at least 10 characters')).toBeDefined();
    expect(api.calls).toEqual([]);
  });

  it('publishes the trimmed post, expires its cached page, then opens it', async () => {
    api.reply('/posts', { data: saved });
    const user = renderForm();

    await user.type(screen.getByLabelText('Title'), '  My first post ');
    await user.type(screen.getByLabelText('Content'), saved.content);
    await user.click(screen.getByRole('button', { name: 'Publish' }));

    await vi.waitFor(() => expect(fake.push).toHaveBeenCalledWith('/posts/my-first-post'));
    expect(sentRequest()).toMatchObject({
      url: '/posts',
      method: 'POST',
      body: { title: 'My first post', content: saved.content },
    });
    expect(refreshPostPage).toHaveBeenCalledWith('my-first-post');
  });

  it('saves an edit with PATCH and expires the cached page', async () => {
    api.reply(`/posts/${saved.id}`, { data: { ...saved, title: 'A better title' } });
    const user = renderForm(saved);

    await user.clear(screen.getByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'A better title');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await vi.waitFor(() => expect(fake.push).toHaveBeenCalledWith('/posts/my-first-post'));
    expect(sentRequest()).toMatchObject({
      method: 'PATCH',
      body: { title: 'A better title', content: saved.content },
    });
    expect(refreshPostPage).toHaveBeenCalledWith('my-first-post');
  });
});
