/// <reference types="vitest" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';

export default defineConfig({
  plugins: [svelte({ hot: false })],
  resolve: {
    alias: {
      '@wm': resolve(__dirname, 'src/wm'),
      '@vfs': resolve(__dirname, 'src/vfs'),
      '@ipc': resolve(__dirname, 'src/ipc'),
      '@shell': resolve(__dirname, 'src/shell'),
      '@apps': resolve(__dirname, 'src/apps'),
      '@components': resolve(__dirname, 'src/components'),
      '@services': resolve(__dirname, 'src/services'),
      '@tokens': resolve(__dirname, 'src/tokens'),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
    environment: 'jsdom',
    globals: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        'src/**/*.d.ts',
        'src/server/**',
        'src/shell/Boot.ts',
      ],
      thresholds: {
        lines: 80,
        functions: 75,
        branches: 50,
        statements: 80,
      },
    },
  },
});
