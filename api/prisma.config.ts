import './src/config/load-env.js';
import { defineConfig } from 'prisma/config';
import { databaseUrl } from './src/config/database-url.js';
import { databaseEnvSchema } from './src/config/env.schema.js';

// `prisma generate` needs no database, so it must work without the variables
// (CI, Docker builds). Commands that do need one fail without a datasource.
const databaseEnv = databaseEnvSchema.safeParse(process.env);

export default defineConfig({
  // A folder: every .prisma file in it is part of the schema.
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
  },
  ...(databaseEnv.success && { datasource: { url: databaseUrl(databaseEnv.data) } }),
});
