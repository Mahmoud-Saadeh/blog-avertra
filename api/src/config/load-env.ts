import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Local development reads the repo-root .env, shared with docker-compose. In
// production the platform injects the variables, so no file is read.
// Variables already set in the environment always take precedence.
if (process.env.NODE_ENV !== 'production') {
  // Same depth from src/config and dist/config.
  const rootEnvFile = resolve(import.meta.dirname, '../../../.env');
  if (existsSync(rootEnvFile)) {
    process.loadEnvFile(rootEnvFile);
  }
}
