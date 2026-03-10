import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';
import { viteFilesystemPlugin } from './src/server/vite-fs-plugin';
import { vitePtyPlugin } from './src/server/vite-pty-plugin';
import { viteGithubPlugin } from './src/server/vite-github-plugin';
import { viteCleanCodePlugin } from './src/server/vite-cleancode-plugin';
import { viteHealthPlugin } from './src/server/vite-health-plugin';
import { viteTokenRoutesPlugin } from './src/api/token-routes';

export default defineConfig({
  server: {
    allowedHosts: true, // permit Cloudflare tunnel + any external hostname
  },
  plugins: [
    svelte(),
    viteHealthPlugin(),
    viteFilesystemPlugin(),
    vitePtyPlugin(),
    viteGithubPlugin(),
    viteCleanCodePlugin(),
    viteTokenRoutesPlugin()
  ],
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
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Vendor splitting for xterm
          if (id.includes('@xterm')) {
            return 'xterm-vendor';
          }
          // Core window manager chunk
          if (id.includes('src/wm/')) {
            return 'wm-core';
          }
          // Virtual file system chunk
          if (id.includes('src/vfs/')) {
            return 'vfs-core';
          }
        },
      },
    },
  },
});
