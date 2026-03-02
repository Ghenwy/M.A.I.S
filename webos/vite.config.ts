import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';
import { viteFilesystemPlugin } from './src/server/vite-fs-plugin';
import { vitePtyPlugin } from './src/server/vite-pty-plugin';

export default defineConfig({
  plugins: [svelte(), viteFilesystemPlugin(), vitePtyPlugin()],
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
            'src/wm/WindowManager.ts',
            'src/wm/DragController.ts',
            'src/wm/ResizeController.ts',
            'src/wm/ZIndexManager.ts',
            'src/wm/StateStore.ts',
          ],
          'vfs-core': [
            'src/vfs/VirtualFileSystem.ts',
            'src/vfs/IDBAdapter.ts',
          ],
        },
      },
    },
  },
});
