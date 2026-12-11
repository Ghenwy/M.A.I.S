import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';

export default defineConfig({
  plugins: [svelte({ hot: false })],
  resolve: {
    alias: {
      '@components': resolve(__dirname, 'src/components'),
      '@services': resolve(__dirname, 'src/services'),
      '@tokens': resolve(__dirname, 'src/theme'),
      '@types': resolve(__dirname, 'src/types')
    }
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.ts', 'test/**/*.test.js'],
    globals: true,
    // Measured, not gated: no thresholds. Scope: the Express server, the root runner scripts and src/*.ts.
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'json-summary'],
      reportsDirectory: './coverage',
      include: ['*.js', 'server/**/*.js', 'src/**/*.ts'],
      exclude: ['**/*.d.ts', '**/*.config.*'],
      reportOnFailure: true
    }
  }
});
