import { z } from 'zod';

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
  WEB_ORIGIN: origin(),
  // Proxy hops in front of the API; 0 when it is exposed directly.
  TRUST_PROXY_HOPS: nonNegativeInt(),
  // HS256 key, used exactly as given (never padded or hashed to fit).
  JWT_ACCESS_SECRET: requiredString().refine(
    (value) => Buffer.byteLength(value, 'utf8') >= 32,
    'must be at least 32 bytes (HS256 key)',
  ),
  DOCS_SECRET: requiredString()
    .min(32, 'must be at least 32 characters')
    .regex(/^[\w-]+$/, 'must only contain letters, digits, "_" and "-" (URL-safe)'),
});

export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type Env = z.infer<typeof envSchema>;
