import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';
import { viteFilesystemPlugin } from './src/server/vite-fs-plugin';
import { vitePtyPlugin } from './src/server/vite-pty-plugin';
import { viteGithubPlugin } from './src/server/vite-github-plugin';
import { viteCleanCodePlugin } from './src/server/vite-cleancode-plugin';

export default defineConfig({
  plugins: [svelte(), viteFilesystemPlugin(), vitePtyPlugin(), viteGithubPlugin(), viteCleanCodePlugin()],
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
        manualChunks: {
          'wm-core': [
            resolve(__dirname, 'src/wm/WindowManager.ts'),
            resolve(__dirname, 'src/wm/DragController.ts'),
            resolve(__dirname, 'src/wm/ResizeController.ts'),
            resolve(__dirname, 'src/wm/ZIndexManager.ts'),
            resolve(__dirname, 'src/wm/StateStore.ts'),
          ],
          'vfs-core': [
            resolve(__dirname, 'src/vfs/VirtualFileSystem.ts'),
            resolve(__dirname, 'src/vfs/IDBAdapter.ts'),
          ],
        },
      },
    },
  },
});
