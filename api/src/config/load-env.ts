import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Development reads the root .env; in production the platform sets the variables.
// Variables already set in the environment win.
if (process.env.NODE_ENV !== 'production') {
  // Same depth from src/config and dist/config.
  const rootEnvFile = resolve(import.meta.dirname, '../../../.env');
  if (existsSync(rootEnvFile)) {
    process.loadEnvFile(rootEnvFile);
  }
}
