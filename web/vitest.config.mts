import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The @/* alias from tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        // Generated shadcn primitives and routing-only files, covered by the build instead.
        'src/components/ui/**',
        'src/app/**',
      ],
      // CI fails if coverage drops. The request layer, hooks and auth state have a higher bar.
      thresholds: {
        statements: 45,
        branches: 45,
        functions: 42,
        lines: 47,
        'src/store/**': { statements: 85, branches: 85, functions: 85, lines: 85 },
        'src/hooks/**': { statements: 90, branches: 85, functions: 90, lines: 90 },
        'src/features/auth/auth.slice.ts': { lines: 90, functions: 85 },
      },
    },
  },
});
