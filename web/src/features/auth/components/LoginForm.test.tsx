import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '@/store/store';
import { apiErrorReply, createFakeApi } from '@/test/fake-api';
import { LoginForm } from './LoginForm';

const fake = vi.hoisted(() => ({
  api: null as ReturnType<typeof createFakeApi> | null,
  replace: vi.fn(),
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
  useRouter: () => ({ replace: fake.replace }),
  useSearchParams: () => new URLSearchParams({ next: '/me/posts' }),
}));

function renderForm() {
  render(
    <Provider store={makeStore()}>
      <LoginForm />
    </Provider>,
  );
  return userEvent.setup();
}

async function signIn(user: ReturnType<typeof userEvent.setup>, password: string) {
  await user.type(screen.getByLabelText('Email'), 'writer@example.test');
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginForm', () => {
  const api = fake.api!;

  beforeEach(() => {
    api.reset();
    fake.replace.mockClear();
  });

  it('shows field errors from the shared schema without calling the API', async () => {
    const user = renderForm();

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter a valid email address')).toBeDefined();
    expect(screen.getByText('Password is required')).toBeDefined();
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true');
    expect(api.calls).toEqual([]);
  });

  it("shows the API's message when the credentials are wrong", async () => {
    api.reply(
      '/auth/login',
      apiErrorReply(401, 'INVALID_CREDENTIALS', 'Invalid email or password'),
    );
    const user = renderForm();

    await signIn(user, 'wrong-password');

    expect((await screen.findByRole('alert')).textContent).toContain('Invalid email or password');
    expect(fake.replace).not.toHaveBeenCalled();
  });

  it('goes to the ?next= page after signing in', async () => {
    api.reply('/auth/login', {
      data: { id: '1', email: 'writer@example.test', name: 'Writer', createdAt: '' },
    });
    const user = renderForm();

    await signIn(user, 'right-password');

    await vi.waitFor(() => expect(fake.replace).toHaveBeenCalledWith('/me/posts'));
  });
});
