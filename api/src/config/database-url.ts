import type { DatabaseEnv } from './env.schema.js';

/** From the POSTGRES_* variables docker-compose also uses, so credentials live in one place. */
export function databaseUrl(env: DatabaseEnv): string {
  const user = encodeURIComponent(env.POSTGRES_USER);
  const password = encodeURIComponent(env.POSTGRES_PASSWORD);
  const database = encodeURIComponent(env.POSTGRES_DB);

  return `postgresql://${user}:${password}@${env.DB_HOST}:${env.DB_PORT}/${database}?schema=public`;
}
