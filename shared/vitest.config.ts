import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    coverage: {
      // Every source file counts; type-only files and the entry point have no code.
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/index.ts', 'src/types/**'],
      // A floor just under the current numbers: CI fails if coverage drops.
      thresholds: { statements: 70, lines: 75 },
    },
  },
});
