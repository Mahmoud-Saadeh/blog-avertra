import type { DatabaseEnv } from './env.schema.js';

/**
 * Builds the Postgres connection string from the same POSTGRES_* variables that
 * docker-compose uses to create the database, so credentials live in one place.
 */
export function databaseUrl(env: DatabaseEnv): string {
  const user = encodeURIComponent(env.POSTGRES_USER);
  // Encoded so characters like @ : / # in a password can't break the URL.
  const password = encodeURIComponent(env.POSTGRES_PASSWORD);
  const database = encodeURIComponent(env.POSTGRES_DB);

  return `postgresql://${user}:${password}@${env.DB_HOST}:${env.DB_PORT}/${database}?schema=public`;
}
