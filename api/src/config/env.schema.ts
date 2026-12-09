import { z } from 'zod';

// Every variable is required and has no default: a missing or invalid value
// stops the app at startup instead of running with a guessed configuration.

const requiredString = () =>
  z
    .string({
      error: (issue) => (issue.input === undefined ? 'is required' : 'must be a string'),
    })
    .trim()
    .min(1, 'must not be empty');

const port = () =>
  requiredString()
    .regex(/^\d+$/, 'must be a port number')
    .transform(Number)
    .pipe(z.number().int().min(1, 'must be a port number').max(65_535, 'must be a port number'));

const nonNegativeInt = () =>
  requiredString()
    .regex(/^\d+$/, 'must be a whole number (0 or more)')
    .transform(Number)
    .pipe(z.number().int().min(0));

// An origin is scheme + host (+ port) with nothing after it, e.g. http://localhost:3000.
const origin = () =>
  requiredString().pipe(
    z
      .url({ protocol: /^https?$/, error: 'must be an http(s) URL', abort: true })
      .refine((value) => {
        const url = new URL(value);
        return url.origin === value;
      }, 'must be an origin only (no path or trailing slash), e.g. http://localhost:3000'),
  );

export const databaseEnvSchema = z.object({
  POSTGRES_USER: requiredString(),
  POSTGRES_PASSWORD: requiredString(),
  POSTGRES_DB: requiredString(),
  DB_HOST: requiredString(),
  DB_PORT: port(),
});

export const envSchema = databaseEnvSchema.extend({
  NODE_ENV: z.enum(['development', 'production'], {
    error: 'must be one of: development, production',
  }),
  PORT: port(),
  // The web app's origin: the only one allowed by CORS.
  WEB_ORIGIN: origin(),
  // Reverse proxies in front of the API (Next.js dev rewrite, Caddy in production),
  // so req.ip is the client's address. 0 when the API is exposed directly.
  TRUST_PROXY_HOPS: nonNegativeInt(),
  // Signs the access-token JWTs (HS256). 32+ bytes, used exactly as given: never padded or hashed.
  // Generate: node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
  JWT_ACCESS_SECRET: requiredString().refine(
    (value) => Buffer.byteLength(value, 'utf8') >= 32,
    'must be at least 32 bytes (HS256 key)',
  ),
  // Secret path segment for the API docs: /api/docs/<DOCS_SECRET>. URL-safe, at least
  // 32 characters, so it can't be guessed. Generate: node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
  DOCS_SECRET: requiredString()
    .min(32, 'must be at least 32 characters')
    .regex(/^[\w-]+$/, 'must only contain letters, digits, "_" and "-" (URL-safe)'),
});

export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type Env = z.infer<typeof envSchema>;
