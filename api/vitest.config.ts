import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    coverage: {
      // Every source file counts. Left out: generated code, and wiring or database code
      // that unit tests can't exercise.
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.spec.ts',
        'src/generated/**',
        'src/main.ts',
        'src/config/load-env.ts',
        'src/**/*.module.ts',
        'src/**/*.repository.ts',
        'src/database/prisma.service.ts',
      ],
      // A floor just under the current numbers: CI fails if coverage drops.
      thresholds: { statements: 77, branches: 68, functions: 75, lines: 79 },
    },
  },
});
