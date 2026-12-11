import { vi } from 'vitest';

type Reply = { data: unknown } | { error: { status: number; data?: unknown } };

/** Stands in for fetchBaseQuery: tests script the replies by URL, and every call is recorded. */
export function createFakeApi() {
  const routes = new Map<string, () => Reply>();
  const calls: string[] = [];

  const baseQuery = vi.fn(async (args: string | { url: string }) => {
    const url = typeof args === 'string' ? args : args.url;
    calls.push(url);
    const reply = routes.get(url);
    if (!reply) throw new Error(`No fake reply for ${url}`);
    return reply();
  });

  return {
    baseQuery,
    calls,
    reply(url: string, reply: Reply | (() => Reply)) {
      routes.set(url, typeof reply === 'function' ? reply : () => reply);
    },
    reset() {
      routes.clear();
      calls.length = 0;
      baseQuery.mockClear();
    },
  };
}

/** The API's error body for a status, as the global exception filter sends it. */
export function apiErrorReply(status: number, code: string, message: string): Reply {
  return { error: { status, data: { error: { statusCode: status, code, message } } } };
}
