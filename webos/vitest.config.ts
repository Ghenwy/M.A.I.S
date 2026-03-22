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
    conditions: ['browser'],
  },
  test: {
    include: ['src/**/*.test.ts'],
    exclude: ['e2e/**', 'src/__tests__/e2e/**', 'node_modules/**', 'dist/**'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['src/__tests__/setup/vitest.setup.ts'],
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'html', 'lcov', 'json'],
      reportsDirectory: './coverage',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        'src/**/*.d.ts',
        'src/server/**',
        // Entry points and wiring (not unit-testable)
        'src/main.ts',
        'src/shell/Boot.ts',
        'src/shell/TopPanel.ts',
        // API route handlers (covered by server integration tests, excluded from jsdom coverage)
        'src/api/token-routes.ts',
        // Pure type declaration files (no runnable code)
        'src/**/types.ts',
        // Static data / icon registries
        'src/lib/icons/index.ts',
        'src/apps/**/fileAssociations.ts',
        // App-specific non-logic files
        'src/apps/system-monitor/SystemMetrics.ts',
        // Example/template files — not production logic, not unit-testable
        'src/middleware/auth-middleware.example.ts',
        // E2E spec — runs under Playwright, not vitest jsdom
        'src/apps/maistack/e2e/maistack.spec.ts',
        // Test utility — not production code
        'src/__tests__/utils/testHelpers.ts',
        // Svelte 5 rune composables in .ts files — require Svelte compiler context
        // not available in vitest jsdom. Tested indirectly via adapter/component tests.
        'src/apps/maistack/providers/useGitState.ts',
        'src/apps/mais-dashboard/components/plan/usePlans.ts',
      ],
      // Generate coverage report even when tests fail
      reportOnFailure: true,
      all: true,
      thresholds: {
        lines: 80,
        functions: 75,
        branches: 50,
        statements: 80,
        // Do not fail the test run if thresholds are not met
        // CI should enforce thresholds separately
        perFile: false,
      },
    },
  },
});
