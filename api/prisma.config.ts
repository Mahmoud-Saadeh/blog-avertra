import './src/config/load-env.js';
import { defineConfig } from 'prisma/config';
import { databaseUrl } from './src/config/database-url.js';
import { databaseEnvSchema } from './src/config/env.schema.js';

// `prisma generate` needs no database (CI, Docker builds), so the URL is optional here.
const databaseEnv = databaseEnvSchema.safeParse(process.env);

export default defineConfig({
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
  },
  ...(databaseEnv.success && { datasource: { url: databaseUrl(databaseEnv.data) } }),
});
