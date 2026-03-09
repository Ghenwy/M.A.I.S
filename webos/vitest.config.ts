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
        // Entry points and wiring (not unit-testable)
        'src/main.ts',
        'src/shell/Boot.ts',
        'src/shell/TopPanel.ts',
        // Infrastructure / seed scripts
        'src/vfs/seedVFS.ts',
        // API route handlers (covered by server integration tests, excluded from jsdom coverage)
        'src/api/token-routes.ts',
        'src/api/token-client.ts',
        'src/api/token-analytics.ts',
        'src/api/token-usage-example.ts',
        // App manifests (pure metadata objects, no executable logic)
        'src/**/manifest.ts',
        // Pure type declaration files (no runnable code)
        'src/**/types.ts',
        // Static data / icon registries
        'src/lib/icons/index.ts',
        'src/apps/**/fileAssociations.ts',
        // App-specific non-logic files
        'src/apps/system-monitor/SystemMetrics.ts',
        'src/apps/settings/TabManager.ts',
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
