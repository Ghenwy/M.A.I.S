import type { AppManifest } from '../types';

export const terminalManifest: AppManifest = {
  id: 'terminal',
  name: 'Terminal',
  version: '1.0.0',
  description: 'Virtual file system terminal emulator',
  icon: 'terminal',
  category: 'utility',
  entrypoint: 'src/apps/terminal/Terminal.svelte',
  windowDefaults: {
    width: 800,
    height: 600,
    minWidth: 400,
    minHeight: 300,
    resizable: true,
    centered: true,
  },
  permissions: {
    vfs: 'read-write',
    clipboard: true,
    notifications: true,
    ipc: ['vfs:change', 'vfs:error'],
  },
  keywords: ['terminal', 'shell', 'cli', 'vfs'],
  fileAssociations: [],
};
