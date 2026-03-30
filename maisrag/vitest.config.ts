import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@domain': resolve(__dirname, 'src/domain'),
      '@ports': resolve(__dirname, 'src/ports'),
      '@adapters': resolve(__dirname, 'src/adapters'),
      '@services': resolve(__dirname, 'src/services'),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.d.ts'],
      reportOnFailure: true,
      all: true,
      thresholds: {
        lines: 40,
        branches: 25,
        perFile: false,
      },
    },
  },
});
