import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NextConfig } from 'next';

// Local development reads the repo-root .env, shared with the API and docker-compose.
// Variables already set in the environment (CI, Docker) take precedence.
const rootEnvFile = resolve(process.cwd(), '../.env');
if (existsSync(rootEnvFile)) {
  process.loadEnvFile(rootEnvFile);
}

const apiUrl = process.env.API_URL;
if (!apiUrl) {
  throw new Error('API_URL is not set: the web app needs the API origin (see .env.example)');
}

const nextConfig: NextConfig = {
  // Self-contained server for the Docker image (web/Dockerfile). The tracing root is the
  // repository root, so files of the shared workspace package are included too.
  output: 'standalone',
  outputFileTracingRoot: resolve(process.cwd(), '..'),
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // Browser calls stay same-origin (/api/...), so auth cookies work the same in dev and production.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
