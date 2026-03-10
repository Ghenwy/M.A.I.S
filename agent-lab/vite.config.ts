import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';

export default defineConfig({
  plugins: [svelte()],
  server: {
    port: 4174,
    proxy: {
      '/api': {
        target: 'http://localhost:4175',
        changeOrigin: true
      },
      '/ws': {
        target: 'ws://localhost:4175',
        ws: true
      }
    }
  },
  resolve: {
    alias: {
      '@components': resolve(__dirname, 'src/components'),
      '@services': resolve(__dirname, 'src/services'),
      '@tokens': resolve(__dirname, 'src/theme'),
      '@types': resolve(__dirname, 'src/types')
    }
  },
  build: {
    target: 'esnext',
    outDir: 'dist'
  }
});
