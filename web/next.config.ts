import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NextConfig } from 'next';

// Development reads the root .env; variables already set (CI, Docker) win.
const rootEnvFile = resolve(process.cwd(), '../.env');
if (existsSync(rootEnvFile)) {
  process.loadEnvFile(rootEnvFile);
}

const apiUrl = process.env.API_URL;
if (!apiUrl) {
  throw new Error('API_URL is not set: the web app needs the API origin (see .env.example)');
}

const nextConfig: NextConfig = {
  // For the Docker image. Traced from the repo root, so the shared package is included.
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
  // The browser stays same-origin, so auth cookies work the same in dev and production.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
