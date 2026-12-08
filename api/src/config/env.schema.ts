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
});

export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type Env = z.infer<typeof envSchema>;
