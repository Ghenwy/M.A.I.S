import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';
import { viteFilesystemPlugin } from './src/server/vite-fs-plugin';
import { vitePtyPlugin } from './src/server/vite-pty-plugin';
import { viteGithubPlugin } from './src/server/vite-github-plugin';
import { viteCleanCodePlugin } from './src/server/vite-cleancode-plugin';
import { viteHealthPlugin } from './src/server/vite-health-plugin';
import { viteTokenRoutesPlugin } from './src/api/token-routes';
import { viteAuditPlugin } from './src/server/vite-audit-plugin';

export default defineConfig({
  plugins: [
    svelte(),
    viteHealthPlugin(),
    viteFilesystemPlugin(),
    vitePtyPlugin(),
    viteGithubPlugin(),
    viteCleanCodePlugin(),
    viteTokenRoutesPlugin(),
    viteAuditPlugin()
  ],
  server: {
    // Since Vite 7 the built-in CORS middleware runs before the plugin middlewares. Left on, it
    // would grant Access-Control-Allow-Origin to any localhost origin and answer preflights
    // before the API guard (vite-fs-plugin) sees them. The guard is the only CORS authority.
    // Vite's Host check stays at its default: it rejects foreign hosts in front of the guard.
    cors: false,
  },
  optimizeDeps: {
    exclude: ['node-pty'],
  },
  ssr: {
    noExternal: ['node-pty', 'ws'],
  },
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
  build: {
    target: 'esnext',
    // PERF-001: chunking strategy -- dashboard panels split by tab.
    // Goal: initial route chunk <= 700KB (baseline was 1.2MB).
    // Each tab chunk is fetched only when the user first activates that tab.
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Vendor: xterm (heavy, only used in Tools tab TerminalOverlay)
          if (id.includes('@xterm')) {
            return 'xterm-vendor';
          }

          // Core infrastructure chunks (always loaded)
          if (id.includes('src/wm/')) {
            return 'wm-core';
          }
          if (id.includes('src/vfs/')) {
            return 'vfs-core';
          }

          // Dashboard tab chunks: each tab loads its own JS only on first activation.

          // Overview tab: AgentObservatory (widgets are eager <15KB each)
          if (id.includes('mais-dashboard/components/AgentObservatory')) {
            return 'dashboard-overview';
          }

          // Memory tab
          if (
            id.includes('mais-dashboard/components/MemoryExplorer') ||
            id.includes('mais-dashboard/components/CascadeTree') ||
            id.includes('mais-dashboard/components/UsageEconomics')
          ) {
            return 'dashboard-memory';
          }

          // Agents tab
          if (
            id.includes('mais-dashboard/components/AgentRoster') ||
            id.includes('mais-dashboard/components/AgentInsightsPanel') ||
            id.includes('mais-dashboard/components/ActivityTriPanel')
          ) {
            return 'dashboard-agents';
          }

          // Plans tab
          if (id.includes('mais-dashboard/components/PlanAnalytics')) {
            return 'dashboard-plans';
          }

          // Intelligence tab
          if (
            id.includes('mais-dashboard/components/IntelligenceEngine') ||
            id.includes('mais-dashboard/components/RemediationCoPilot') ||
            id.includes('mais-dashboard/components/SessionIntelligence') ||
            id.includes('mais-dashboard/components/ReportGenerator')
          ) {
            return 'dashboard-intelligence';
          }

          // Quality tab
          if (
            id.includes('mais-dashboard/components/CleanCodePanel') ||
            id.includes('mais-dashboard/components/AgentBenchmarkPanel')
          ) {
            return 'dashboard-quality';
          }

          // Tools tab (TerminalOverlay is especially heavy due to xterm dependency)
          if (
            id.includes('mais-dashboard/components/TerminalOverlay') ||
            id.includes('mais-dashboard/components/TelegramPanel') ||
            id.includes('mais-dashboard/components/AlertThresholds')
          ) {
            return 'dashboard-tools';
          }

          // GitHub tab
          if (id.includes('mais-dashboard/components/GithubPanel')) {
            return 'dashboard-github';
          }
        },
      },
    },
  },
});
